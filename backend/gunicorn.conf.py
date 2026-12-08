import os

# ONE worker on purpose: device state and rate limits live in process memory,
# so several workers would each have their own copy. Threads share that memory.
workers = 1
threads = 4
bind = f"0.0.0.0:{os.getenv('PORT', '5000')}"
timeout = 30
accesslog = "-"