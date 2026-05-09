DEFAULT_CURRENCY_CODE = "EGP"
DEFAULT_CURRENCY_NAME = "Egyptian Pound"
DEFAULT_CURRENCY_SYMBOL = "EGP"
USD_TO_EGP_RATE = 50


def format_money(amount: float | int | str, decimals: int = 2) -> str:
    value = float(amount or 0)
    return f"{value:,.{decimals}f} {DEFAULT_CURRENCY_CODE}"
