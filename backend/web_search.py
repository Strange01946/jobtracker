def search_urls(client, query: str, api_key: str, *, freshness: str | None = None) -> list[str]:
    params = {"q": query, "count": 10}
    if freshness:
        params["freshness"] = freshness
    response = client.get(
        "https://api.search.brave.com/res/v1/web/search",
        params=params,
        headers={"X-Subscription-Token": api_key, "Accept": "application/json"},
    )
    response.raise_for_status()
    data = response.json()
    web = data.get("web") if isinstance(data, dict) else None
    results = web.get("results") if isinstance(web, dict) else None
    if not isinstance(results, list):
        return []
    return [result["url"] for result in results if isinstance(result, dict) and isinstance(result.get("url"), str)]
