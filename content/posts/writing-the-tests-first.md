---
title: "Writing the tests first for a product catalog API"
date: 2026-11-13
project: product-catalog-tdd
summary: "Factories for test data, unit tests before routes, and Behave scenarios that use the admin page like a person would."
---
Twenty-nine unit tests and nine Behave scenarios cover the catalog service. Writing them first changed how the routes turned out.

## Factories over fixtures

factory-boy builds a fresh, valid product for every test, so a test only spells out the field it cares about.

## Scenarios a store owner would recognise

```gherkin
Scenario: Search by category
    When I visit the "Home Page"
    And I select "Food" in the "Category" dropdown
    And I press the "Search" button
    Then I should see "Big Mac" in the results
```

Behave runs these against the real admin page in a browser through Selenium, so a broken button fails the build as surely as a broken route.

The Given, When, Then shape is the one my user story template asked for back in August. There it was a way to write acceptance criteria; here ==the same sentences run as tests==.
