"""Container ingress: keep the loopback-only ingestion API off the public port.

Jacob's original app.main:app remains unchanged for local/demo ingestion. All
other requests and the worker lifespan pass through to that same application.
This is not real identity authentication; hosted demos remain voice-disabled.
"""
from fastapi.responses import JSONResponse

from app.main import app as care_app


class HostedCareApp:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] == "http" and scope.get("path", "").rstrip("/") == "/v1/events":
            await JSONResponse({"detail": "Not Found"}, status_code=404)(scope, receive, send)
            return
        await self.app(scope, receive, send)


app = HostedCareApp(care_app)
