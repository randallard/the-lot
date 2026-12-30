# 2026-12-29 (49): hints off a map

square-one looks hints up now instead of searching for each (its journal 68): 9 ms at the median on this machine where it was 98, and 0.11 seconds at the worst where it was 2.2. The first takes about a second. Branch `legal-starts`, with `lessons` merged in.

`mayBy` gives the same filter for the same moves. square-one keeps how far everything is for each filter, and the worker gets a new copy of a class's list with every question, so without this each hint in a lesson would have worked it out again, about 70 ms.

**Not known:** how long the first one takes on a phone.
