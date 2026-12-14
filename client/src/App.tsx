import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';

function StorefrontBootstrap(): React.ReactElement {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 px-6 py-16">
      <section className="max-w-xl w-full rounded-2xl bg-white p-8 shadow-sm border border-gray-200 text-center">
        <span className="inline-flex items-center rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
          Oppenheimer Store
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-gray-900">
          Enterprise Multi-Category Storefront
        </h1>
        <p className="mt-3 text-sm text-gray-600">
          Frontend client initialized with React 18, React Router, and Tailwind CSS.
        </p>
      </section>
    </main>
  );
}

export function App(): React.ReactElement {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="*" element={<StorefrontBootstrap />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
