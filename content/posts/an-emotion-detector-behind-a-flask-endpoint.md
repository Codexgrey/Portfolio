---
title: "An emotion detector behind a Flask endpoint"
date: 2026-10-10
project: emotion-detector
summary: "Watson NLP for the scores, a package for the function, five unit tests, and a bug I found while writing this."
---
The final project for IBM's Developing AI Applications with Python and Flask wraps a Watson NLP model in a small web app. You type a sentence and get scores for anger, disgust, fear, joy and sadness, and the strongest of the five.

## The function

`emotion_detector()` posts the text to Watson's EmotionPredict endpoint and reads the five scores from the first prediction:

```python
response = requests.post(url, json=myobj, headers=header)
if response.status_code == 200:
    res = json.loads(response.text)
    anger_score = res["emotionPredictions"][0]["emotion"]["anger"]
    ...
dominant = max(scores, key=scores.get)
```

`max()` with `key=scores.get` compares the scores but returns the key, so the result is the name of the emotion rather than its number.

## Package, tests, server

The function lives in an `EmotionDetection` package, so the server and the tests import it the same way. A unittest case checks one sentence per emotion: "I am glad this happened" has to come back as joy, "I am really mad about this" as anger.

`server.py` serves the page at `/` and the analysis at `/emotionDetector?textToAnalyze=`, on port 5000. An empty string gets "Invalid text! Please try again!" before the API is called.

## The bug

Tracing bad input for this post, I found a path that fails. When Watson rejects the text with a 400, the function sets all five scores to `None` and still calls `max()`, and Python cannot compare `None` with `None`:

```text
TypeError: '>' not supported between instances of 'NoneType' and 'NoneType'
```

The request ends in a 500 instead of the friendly message. The server's own `if dominant_emotion is None` check can never help, because `max()` always returns a key. ==The fix is to return early==: on a 400, return the five `None` scores with `dominant_emotion: None` and skip `max()`, then have the server check that field.
