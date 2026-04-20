curl "https://api.x-aio.com/v1/chat/completions" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "kimi-k2.5",
    "messages": [
      { "role": "user", "content": "写一首关于春天的诗" }
    ],
    "max_tokens": 500
  }'

当前实测可用模型：kimi-k2.5
