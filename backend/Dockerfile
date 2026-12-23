FROM python:3.15-slim

ENV PYTHONUNBUFFERED=1
WORKDIR /srv

# Install dependencies first, so a code change doesn't download them again.
COPY pyproject.toml ./
RUN mkdir app && touch app/__init__.py && pip install --no-cache-dir . && rm -rf app build

COPY alembic.ini ./
COPY migrations ./migrations
COPY app ./app

# The database file lives in /data, outside the code.
RUN useradd --system --no-create-home resolve && mkdir /data && chown resolve /data
USER resolve

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
