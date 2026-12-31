"""Run supervised evaluation on the curated bilingual civic dataset and print exact metrics."""
import json
from app.classifiers.complaint_classifier import train_and_evaluate

if __name__ == "__main__":
    report = train_and_evaluate(force=True)
    print(json.dumps(report, indent=2))
