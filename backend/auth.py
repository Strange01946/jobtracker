import os
from typing import Annotated

import httpx
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer


bearer = HTTPBearer(auto_error=False)


async def require_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> None:
    if not credentials:
        raise HTTPException(
            status_code=401,
            detail="Sign in to use application analysis.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    url = os.getenv("SUPABASE_URL", "").rstrip("/")
    key = os.getenv("SUPABASE_PUBLISHABLE_KEY")
    if not url or not key:
        raise HTTPException(status_code=503, detail="Analysis sign-in verification is not configured.")

    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            response = await client.get(
                f"{url}/auth/v1/user",
                headers={"apikey": key, "Authorization": f"Bearer {credentials.credentials}"},
            )
    except httpx.RequestError as error:
        raise HTTPException(status_code=503, detail="Could not verify your sign-in. Try again in a moment.") from error

    if response.status_code in (400, 401, 403):
        raise HTTPException(
            status_code=401,
            detail="Your session is invalid or has expired. Sign in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if response.status_code == 200:
        try:
            user = response.json()
        except ValueError:
            user = None
        if isinstance(user, dict) and isinstance(user.get("id"), str) and user["id"]:
            return

    raise HTTPException(status_code=503, detail="Could not verify your sign-in. Try again in a moment.")
