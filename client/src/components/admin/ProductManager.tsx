import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import type { Product } from '../../../../shared/types';
import { useToast } from '../../context';
import { enterpriseService, productService } from '../../services';
import { Badge, Button, Modal, Skeleton } from '../ui';

interface ProductFormState {
  title: string;
  basePrice: string;
  stockQuantity: string;
  categoryName: string;
  brandName: string;
  description: string;
}

const EMPTY_FORM: ProductFormState = {
  title: '',
  basePrice: '49.99',
  stockQuantity: '25',
  categoryName: 'Electronics',
  brandName: 'Oppenheimer',
  description: '',
};

export function ProductManager(): React.ReactElement {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const { success, error } = useToast();

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await productService.getProducts({ limit: 50 });
      setProducts(res.products);
    } catch (err) {
      error('Failed to load catalog', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setLoading(false);
    }
  }, [error]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.brandName.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q)
    );
  }, [products, query]);

  const openCreateModal = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditing(product);
    setForm({
      title: product.title,
      basePrice: String(product.basePrice),
      stockQuantity: String(product.stockQuantity),
      categoryName: product.categoryName,
      brandName: product.brandName,
      description: product.description,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(form.basePrice);
    const stock = Number(form.stockQuantity);
    if (!form.title.trim() || !Number.isFinite(price) || price <= 0) {
      error('Invalid product fields', 'Title and a positive price are required.');
      return;
    }

    setSaving(true);
    try {
      const payload: Partial<Product> = {
        title: form.title.trim(),
        basePrice: price,
        stockQuantity: Math.max(0, Math.floor(stock || 0)),
        inStock: (stock || 0) > 0,
        categoryName: form.categoryName.trim() || 'General',
        brandName: form.brandName.trim() || 'Oppenheimer',
        description: form.description.trim() || form.title.trim(),
      };

      if (editing) {
        const updated = await enterpriseService.updateProduct(editing.id, payload);
        setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        success('Product updated', updated.title);
      } else {
        const created = await enterpriseService.createProduct(payload);
        setProducts((prev) => [created, ...prev]);
        success('Product created', created.title);
      }
      setModalOpen(false);
    } catch (err) {
      error('Save failed', err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product: Product) => {
    try {
      await enterpriseService.deleteProduct(product.id);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      success('Product deleted', product.title);
    } catch (err) {
      error('Delete failed', err instanceof Error ? err.message : 'Unable to delete product.');
    }
  };

  const handleExportCsv = async () => {
    try {
      const csv = await enterpriseService.exportProductsCsv();
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'oppenheimer-products.csv';
      link.click();
      URL.revokeObjectURL(url);
      success('Exported products CSV');
    } catch (err) {
      error('Export failed', err instanceof Error ? err.message : 'Try again.');
    }
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Product Catalog Manager</h2>
          <p className="text-xs text-gray-500">Create, edit, export, or archive marketplace SKUs.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter SKUs..."
              aria-label="Filter catalog products"
              className="rounded-lg border border-gray-300 bg-gray-50 py-1.5 pl-8 pr-3 text-xs"
            />
          </div>
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </Button>
          <Button size="sm" onClick={openCreateModal}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Product
          </Button>
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-56 w-full rounded-xl" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 text-xs uppercase text-gray-500">
              <tr>
                <th className="py-2 pr-4">Title</th>
                <th className="py-2 px-3">Category</th>
                <th className="py-2 px-3">Price</th>
                <th className="py-2 px-3">Stock</th>
                <th className="py-2 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 pr-4 font-medium text-gray-900">{p.title}</td>
                  <td className="py-2.5 px-3 text-gray-600">{p.categoryName}</td>
                  <td className="py-2.5 px-3 font-semibold">${p.basePrice.toFixed(2)}</td>
                  <td className="py-2.5 px-3">
                    <Badge variant={p.stockQuantity <= 5 ? 'warning' : 'success'}>
                      {p.stockQuantity}
                    </Badge>
                  </td>
                  <td className="py-2.5 pl-3 text-right whitespace-nowrap space-x-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(p)}
                      className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-brand-600"
                      aria-label={`Edit ${p.title}`}
                    >
                      <Edit3 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
                      className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-rose-600"
                      aria-label={`Delete ${p.title}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.title}` : 'Create Product'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="pm-title" className="block text-xs font-semibold text-gray-700 mb-1">
              Product Title
            </label>
            <input
              id="pm-title"
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pm-price" className="block text-xs font-semibold text-gray-700 mb-1">
                Base Price ($)
              </label>
              <input
                id="pm-price"
                type="number"
                step="0.01"
                value={form.basePrice}
                onChange={(e) => setForm((f) => ({ ...f, basePrice: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pm-stock" className="block text-xs font-semibold text-gray-700 mb-1">
                Stock Quantity
              </label>
              <input
                id="pm-stock"
                type="number"
                value={form.stockQuantity}
                onChange={(e) => setForm((f) => ({ ...f, stockQuantity: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pm-cat" className="block text-xs font-semibold text-gray-700 mb-1">
                Category
              </label>
              <input
                id="pm-cat"
                type="text"
                value={form.categoryName}
                onChange={(e) => setForm((f) => ({ ...f, categoryName: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="pm-brand" className="block text-xs font-semibold text-gray-700 mb-1">
                Brand
              </label>
              <input
                id="pm-brand"
                type="text"
                value={form.brandName}
                onChange={(e) => setForm((f) => ({ ...f, brandName: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="pm-desc" className="block text-xs font-semibold text-gray-700 mb-1">
              Description
            </label>
            <textarea
              id="pm-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              {editing ? 'Save Changes' : 'Create Product'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
