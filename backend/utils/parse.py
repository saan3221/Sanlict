"""Extract fenced html/css/js code blocks from a model response.

The generate system prompt asks the model for a short explanation followed by
up to three fenced blocks labelled ```html / ```css / ```js. This turns that
raw text into ``(message, {"html","css","js"})`` where message is the prose
with the recognised code blocks stripped out.
"""
import re

_FENCE_RE = re.compile(
    r"```[ \t]*(?P<lang>[a-zA-Z0-9+#]+)?[ \t]*\r?\n(?P<body>.*?)```",
    re.DOTALL,
)

_LANG_MAP = {
    "html": "html",
    "htm": "html",
    "markup": "html",
    "css": "css",
    "js": "js",
    "javascript": "js",
    "jsx": "js",
}


def parse_code_response(text):
    """Return ``(message, code)`` where code has html/css/js keys (None if absent)."""
    code = {"html": None, "css": None, "js": None}
    if not text:
        return "", code

    spans = []  # (start, end, mapped_key_or_None)
    for match in _FENCE_RE.finditer(text):
        lang = (match.group("lang") or "").lower()
        key = _LANG_MAP.get(lang)
        body = match.group("body").strip("\n")
        if key and code[key] is None:
            code[key] = body
        spans.append((match.start(), match.end(), key))

    # Build the message from the text with recognised code blocks removed.
    parts = []
    last = 0
    for start, end, key in spans:
        if key:
            parts.append(text[last:start])
            last = end
    parts.append(text[last:])

    message = "".join(parts).strip()
    message = re.sub(r"\n{3,}", "\n\n", message).strip()
    if not message:
        message = "Here's the generated code."
    return message, code
