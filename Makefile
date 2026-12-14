.PHONY: install build start dev lint typecheck test ci seed clean docker-build docker-run compose-up compose-down help

install:
	npm install

build:
	npm run build

start:
	npm start

dev:
	npm run dev &
	npm run dev:server

lint:
	npm run lint

typecheck:
	npm run typecheck

test:
	npm test

ci:
	npm run ci

seed:
	npm run seed

clean:
	rm -rf dist server/dist

docker-build:
	docker build -t oppenheimer-store .

docker-run:
	docker run --rm -p 5000:5000 oppenheimer-store

compose-up:
	docker compose up -d --build

compose-down:
	docker compose down

help:
	@echo "Oppenheimer E-Commerce — make install|build|start|dev|lint|typecheck|test|ci|seed|clean|docker-build|docker-run|compose-up|compose-down"
