import json

def summarize_openapi():
    try:
        with open("openapi.json", "r") as f:
            schema = json.load(f)
        
        paths = schema.get("paths", {})
        routes_summary = []
        for path, methods in paths.items():
            for method, details in methods.items():
                tags = ", ".join(details.get("tags", []))
                routes_summary.append(f"- **{method.upper()}** `{path}` ({tags})")
        
        models = schema.get("components", {}).get("schemas", {})
        models_summary = []
        for model_name in models.keys():
            models_summary.append(f"- {model_name}")

        with open("backend_summary.md", "w") as f:
            f.write("# Backend API Routes\n")
            f.write("\n".join(routes_summary))
            f.write("\n\n# Backend Models\n")
            f.write("\n".join(models_summary))
        
        print("Summary written to backend_summary.md")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    summarize_openapi()
