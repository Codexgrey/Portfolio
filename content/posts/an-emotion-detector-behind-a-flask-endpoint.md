---
title: "An emotion detector behind a Flask endpoint"
date: 2026-10-10
project: emotion-detector
summary: "Watson NLP for the scores, a package for the function, one test that checks five sentences, and a bug I found while writing this."
---
The [final project](https://www.coursera.org/learn/python-project-for-ai-application-development/home/module/3) for IBM's Developing AI Applications with Python and Flask wraps a Watson NLP model in a small web app. You type a sentence and get scores for anger, disgust, fear, joy and sadness, and the name of the strongest of the five.

The course builds up to it in order. The first module covers static code analysis with pylint, unit testing and Python packaging; the second covers Flask routes and error handling; the third puts them together twice, first in a sentiment analysis practice project and then in this one. The repository history follows the same order: the function, then the package, then the tests, then the server, then the error handling, then a last pass for the linter.

## The function

`emotion_detector()` posts the text to Watson's EmotionPredict endpoint, which the course hosts inside its lab environment. The request names the model in a header and wraps the text in a `raw_document`:

```python
url = 'https://sn-watson-emotion.labs.skills.network/v1/watson.runtime.nlp.v1/NlpService/EmotionPredict'
header = {"grpc-metadata-mm-model-id": "emotion_aggregated-workflow_lang_en_stock"}
myobj = { "raw_document": { "text": text_to_analyze } }
response = requests.post(url, json=myobj, headers=header)
```

On a 200, the five scores come from the first prediction in the response, and one line picks the winner:

```python
dominant = max(scores, key=scores.get)
```

`max()` with `key=scores.get` compares the scores but returns the key, so the result is the name of the emotion rather than its number.

## Package, tests, server

The function lives in an `EmotionDetection` package whose `__init__.py` exports it, so the server and the tests import it the same way, with one short line.

The test is one unittest method with five assertions, one sentence per emotion: "I am glad this happened" has to come back as joy, "I am really mad about this" as anger, and so on through disgust, sadness and fear. It calls the real Watson endpoint, so strictly it is an integration test. It proves the whole chain works, but it needs the network and the lab's service, and it would fail on a train. A unit test would replace `requests.post` with a mock that returns a fixed response; the TDD course later in the specialization covers exactly that.

`server.py` serves the page at `/` and the analysis at `/emotionDetector?textToAnalyze=`, on port 5000. An empty string gets "Invalid text! Please try again!" before the API is called. The error handling came near the end: one commit added branches for a 400 and for any other status to the function and gave the empty-text check that message, and the last commit tidied the code for pylint.

## The bug

Tracing bad input for this post, I found a path that fails. When Watson rejects the text with a 400, the function sets all five scores to `None` and still calls `max()`, and Python cannot compare `None` with `None`:

```text
TypeError: '>' not supported between instances of 'NoneType' and 'NoneType'
```

The request ends in a 500 instead of the friendly message. The server's own `if dominant_emotion is None` check can never help, because `max()` always returns a key, never `None`. The server also works out the dominant emotion a second time, from the same scores, rather than reading the one the function returned, so the same crash is waiting there too.

The fix is to return early. On a 400, the function returns the five `None` scores with `dominant_emotion: None` and skips `max()`. The server then reads `dominant_emotion` from the result instead of computing it again, and shows the friendly message when it is `None`.

One more thing the linter could not catch: the response string says `'fear" :`, a single quote closed by a double one. It sits inside an f-string, so Python is happy, and the page shows it as typed.

## Lessons learnt

- Test the unhappy path. Five sentences that work say nothing about the one that does not; a test that sends text Watson rejects would have found this bug on day one.
- Compute a value once and pass it along. Two copies of the same logic means two places to fix.
- Know what a test depends on. A test that calls a live service is useful, but it is not a unit test, and it will fail for reasons that have nothing to do with your code.
- A linter is a floor, not a ceiling. pylint checks style and obvious mistakes, not whether the program does the right thing.
