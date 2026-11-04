FROM python:3.11-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY backend/pyproject.toml* backend/requirements.txt* ./
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu && \
    pip install --no-cache-dir fastapi uvicorn pydantic pydantic-settings sqlalchemy pandas numpy scikit-learn statsmodels python-multipart "python-jose[cryptography]" passlib bcrypt reportlab httpx pytest

COPY backend /app/backend
COPY data /app/data

ENV PYTHONPATH=/app/backend

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
