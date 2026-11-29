"""One-command launcher for the CvSU DCEEE Laboratory Inventory System."""
import os
from backend.app import create_app

app = create_app()

if __name__ == "__main__":
    host = os.getenv("FLASK_HOST", "127.0.0.1")
    port = int(os.getenv("FLASK_PORT", "5000"))
    debug = os.getenv("FLASK_DEBUG", "true").lower() == "true"
    print(f"\n[DCEEE Lab System] Running at http://{host}:{port}")
    app.run(host=host, port=port, debug=debug)
