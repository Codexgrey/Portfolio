---
title: "Writing the tests first for a product catalog API"
date: 2026-11-13
project: product-catalog-tdd
summary: "Factories for test data, thirty unit tests, and nine Behave scenarios that use the admin page like a person would."
---
The [final project](https://www.coursera.org/learn/test-and-behavior-driven-development-tdd-bdd/home/module/6) of IBM's Test and Behavior Driven Development course is the backend of an online store's product catalog: a Flask REST API that creates, reads, updates, deletes and lists products, plus an admin page that the course provides. It comes in two parts. In the first, test-driven development: write a test for the model or a route, watch it fail, then write the code that makes it pass. In the second, behaviour-driven development: describe what an administrator does on the admin page, in plain sentences, and have a browser check it.

Thirty unit tests and nine Behave scenarios cover the service now: fourteen tests for the model, fifteen for the routes and one for the command that creates the database.

## Factories over fixtures

A test needs data, and data typed out by hand in every test goes stale. The course's answer is a factory. factory-boy builds a fresh, valid product for every test:

```python
class ProductFactory(factory.Factory):
    id = factory.Sequence(lambda n: n)
    name = FuzzyChoice(choices=["Hats", "Pants", "Shirt", "Apple", "Banana", ...])
    description = factory.Faker("text")
    price = FuzzyDecimal(0.5, 2000.0, 2)
    available = FuzzyChoice(choices=[True, False])
    category = FuzzyChoice(choices=[Category.UNKNOWN, Category.CLOTHS, Category.FOOD, ...])
```

Every field is valid and random, so a test only spells out the field it cares about. The query tests use that: create ten products, take the category of the first, count how many of the ten share it, then ask the API for that category and check the count matches. Because the data is different on every run, a test that only passes for one lucky set of products fails sooner or later.

## The routes the tests asked for

The list route is where writing the tests first shaped the code most. The tests asked for one endpoint, `GET /products`, that filters by name, category or availability depending on the query string, and the route grew to match:

```python
if name:
    products = Product.find_by_name(name)
elif category:
    category_val = getattr(Category, category.upper())
    products = Product.find_by_category(category_val)
elif available:
    available_val = available.lower() in ["true", "yes", "1"]
    products = Product.find_by_availability(available_val)
else:
    products = Product.all()
```

The query string is always text, so the route turns it into the types the model expects: a category name into the enum, "true" or "yes" or "1" into a boolean.

Coverage drove the rest. After the first pass the linter scored 10/10 and coverage stood at 93%, so the next commits went after the paths no test reached yet: finding by price, listing everything, updating a product with no id, and deserializing a product with a bad category or a non-boolean `available`.

## Scenarios a store owner would recognise

Each scenario starts from the same four products. A Background table lists them, and before every scenario a step deletes whatever is in the catalog and posts the four through the API: a red fedora, blue shoes, a Big Mac and full bed sheets. Then it uses the admin page:

```gherkin
Scenario: Search by category
    When I visit the "Home Page"
    And I select "Food" in the "Category" dropdown
    And I press the "Search" button
    Then I should see "Big Mac" in the results
```

Behave matches each sentence to a Python step, and the steps drive a real browser through Selenium, so a broken button fails the build as surely as a broken route. Steps can share state through Behave's `context`: the Create scenario copies the new product's id into `context.clipboard`, clears the form, pastes the id back and retrieves the product, which proves the record was really saved.

The Given, When, Then shape is [the one my user story template asked for back in August](#writing/user-stories-as-an-issue-template). There it was a way to write acceptance criteria; here the same sentences run as tests. Six of the ten stories from that plan became routes and scenarios in this project.

## Lessons learnt

- Tests written first are a design tool. They decided the shape of the list route before there was a route to test.
- Use factories, not hand-typed data. Random valid data finds the assumptions you didn't know you had.
- Let coverage point at what is untested. Several of the paths mine was missing handled bad input, the kind that breaks in production.
- Commit as you go. My history has the tests and the code arriving in a few commits minutes apart, so the red, green, refactor rhythm I worked in doesn't show. One commit per test and the code that passes it would tell that story.
- Ask the API something it does not know. A category that does not exist, like `?category=shoes`, makes `getattr` raise an error and the route answer with a 500; a test for it would have pushed the route to answer 400 instead.
