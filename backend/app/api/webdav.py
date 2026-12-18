from a2wsgi import WSGIMiddleware
from wsgidav.dc.base_dc import BaseDomainController
from wsgidav.wsgidav_app import WsgiDAVApp

from app.core.config import STORAGE_DIR
from app.core.database import SessionLocal
from app.core.models import User
from app.api.auth import _verify_password

class ItemAuthController(BaseDomainController):
    def get_domain_realm(self, path_info, environ):
        return "CloudLoom"

    def require_authentication(self, realm, environ):
        return True

    def basic_auth_user(self, realm, user_name, password, environ):
        with SessionLocal() as db:
            user = db.query(User).filter(User.username == user_name).first()

            if not user:
                return False

            return _verify_password(password, user.password_hash)

    def supports_http_digest_auth(self):
        return False


def create_webdav_app():
    config = {
        "host": "0.0.0.0",
        "port": 8000,
        "mount_path": "/webdav",
        "provider_mapping": {"/": str(STORAGE_DIR)},
        "dir_browser": {"enable": False},
        "http_authenticator": {
            "domain_controller": ItemAuthController,
            "accept_basic": True,
            "accept_digest": False,
            "default_to_digest": False,
        },
        "verbose": 1,
    }

    return WSGIMiddleware(WsgiDAVApp(config))