from flask import Blueprint, make_response, render_template

payment_return_bp = Blueprint("payment_return", __name__)


@payment_return_bp.get("/payment-return")
def payment_return():
    response = make_response(render_template("payment_return.html"))
    response.headers["Cache-Control"] = "no-store"
    response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response
