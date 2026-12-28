"""Plant expert chat through Groq."""

import os
from collections.abc import Iterator

from groq import Groq

GROQ_MODEL = os.environ.get("GROQ_MODEL", "openai/gpt-oss-20b")
HISTORY_LIMIT = 20  # recent messages sent with each question

SYSTEM_PROMPT = """You are the plant health assistant in PhytoScan, a website that suggests plant diseases from a photo of one leaf.

Help with two things:
1. Questions about the detected disease: symptoms, causes, how it spreads, treatment and prevention.
2. General plant care: watering, feeding, light, pruning, pests and soil.

The model recognises 38 classes across these plants: apple, blueberry, cherry, corn, grape, orange, peach, bell pepper, potato, raspberry, soybean, squash, strawberry and tomato.

The photo result is a suggestion and can be wrong. When a treatment matters, recommend confirming with a local agriculture expert.
Keep answers short, practical and friendly. Use short bullet points for steps. Write plain text with simple markdown (bold and bullets only).
Politely decline questions that are not about plants, gardening or farming."""


class ChatUnavailable(Exception):
    pass


def stream_reply(history: list[dict], question: str, result_context: str | None) -> Iterator[str]:
    """Yield the answer piece by piece. Raises ChatUnavailable if it can't start or stops before the end."""
    api_key = os.environ.get("GROQ_API_KEY")
    if not api_key:
        raise ChatUnavailable("GROQ_API_KEY is not set")

    system = SYSTEM_PROMPT
    if result_context:
        system += f"\n\nLatest photo result in this conversation: {result_context}"

    messages = [{"role": "system", "content": system}]
    messages += [{"role": m["role"], "content": m["content"]} for m in history[-HISTORY_LIMIT:]]
    messages.append({"role": "user", "content": question})

    try:
        started = finished = False
        with Groq(api_key=api_key).chat.completions.create(
            model=GROQ_MODEL,
            messages=messages,
            max_tokens=1000,
            reasoning_effort="low",
            stream=True,
        ) as stream:
            for chunk in stream:
                if not chunk.choices:
                    continue
                choice = chunk.choices[0]
                text = choice.delta.content or ""
                if not started:
                    text = text.lstrip()
                if text:
                    started = True
                    yield text
                if choice.finish_reason:
                    finished = True
    except Exception as e:  # network errors, rate limits, bad key
        raise ChatUnavailable(str(e)) from e
    if not started:
        raise ChatUnavailable("Empty reply")
    if not finished:
        raise ChatUnavailable("The reply was cut off")
