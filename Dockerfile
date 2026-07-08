FROM python:3.10-slim

# Set environment variables
ENV PYTHONUNBUFFERED=1
ENV PORT=8080

# Set working directory
WORKDIR /app

# Copy project files
COPY . .

# Expose the port dynamically assigned by Cloud Run
EXPOSE 8080

# Command to run the application
CMD ["python", "server.py"]
