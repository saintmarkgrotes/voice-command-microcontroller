"""Password-change policy, separate from HTTP routing."""

from app.security.rate_limit import enforce_rate_limit
from app.utils.validators import validate_password_change_request


class PasswordService:
    def __init__(self, auth_service, limiter):
        self._auth = auth_service
        self._limiter = limiter

    def change(self, user, data):
        # Count every attempt, atomically, before expensive password hashing.
        enforce_rate_limit(self._limiter, user.username.lower())
        current_password, new_password = validate_password_change_request(data)
        self._auth.change_password(user, current_password, new_password)
