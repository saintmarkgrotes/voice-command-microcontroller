"""Exact, conservative voice aliases for registered simulated devices."""
import re

from app.errors import BadRequestError

NEGATIONS = set("not no nope dont doesnt wont cant cannot never cancel without".split())
CONDITIONS = set("if whether when while unless".split())
QUESTIONS = set("is are was what whats why how where which who does did".split())
# Mirrors the built-in vocabulary and filler words in registeredPhrases.js.
BUILTIN_WORDS = set("light lights lamp lamps fan fans door doors pump pumps on start activate enable run off stop deactivate disable open close shut down turn switch the a please water".split())
DEVICE_GROUPS = [set(words.split()) for words in ("light lights lamp lamps", "fan fans", "door doors", "pump pumps")]
ACTION_GROUPS = [set(words.split()) for words in ("on start activate enable run", "off stop deactivate disable", "open", "close shut")]


def normalize_phrase(value):
    return re.sub(r"[^a-z0-9]+", " ", re.sub(r"['’`]", "", value.lower())).strip()


def validate_phrase(value):
    if not isinstance(value, str) or not 1 <= len(value.strip()) <= 100:
        raise BadRequestError("Command phrases must contain 1–100 characters.")
    phrase = normalize_phrase(value)
    tokens = phrase.split()
    if not tokens or any(word in NEGATIONS | CONDITIONS for word in tokens) or tokens[0] in QUESTIONS:
        raise BadRequestError("Use a direct command without negations, questions or conditions.")
    if all(word in BUILTIN_WORDS for word in tokens):
        raise BadRequestError("Include a unique device name or word in each custom command.")
    command_tokens = set(re.sub(r"\bshut (off|down)\b", "off", phrase).split())
    if any(sum(bool(group & command_tokens) for group in groups) > 1 for groups in (DEVICE_GROUPS, ACTION_GROUPS)):
        raise BadRequestError("Use one device and one action in each command phrase.")
    return phrase
