.PHONY: install dev pretrain benchmarks test lint build clean

install:
	python3 -m venv .venv
	.venv/bin/pip install --upgrade pip
	.venv/bin/pip install torch fastapi uvicorn pydantic pydantic-settings sqlalchemy pandas numpy scikit-learn statsmodels python-multipart "python-jose[cryptography]" passlib bcrypt reportlab httpx pytest
	cd frontend && npm install

pretrain:
	PYTHONPATH=backend .venv/bin/python -m app.ml.pretrain --series 50 --epochs 10

benchmarks:
	PYTHONPATH=backend .venv/bin/python -m app.ml.run_benchmarks

test:
	PYTHONPATH=backend .venv/bin/pytest backend/tests/
	cd frontend && npm run build

dev-backend:
	PYTHONPATH=backend .venv/bin/uvicorn app.main:app --reload --port 8000

dev-frontend:
	cd frontend && npm run dev

dev:
	@echo "Run 'make dev-backend' in one terminal and 'make dev-frontend' in another."

build:
	cd frontend && npm run build

clean:
	rm -rf dist frontend/dist .pytest_cache revcast.db
