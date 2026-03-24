"""
Mock face comparison service.

Compares the face on an ID card photo against a live selfie to determine
if they belong to the same person.

TODO (AWS Rekognition):
    import boto3
    client = boto3.client('rekognition', region_name='us-east-1')
    with open(source_path, 'rb') as src, open(target_path, 'rb') as tgt:
        response = client.compare_faces(
            SourceImage={'Bytes': src.read()},
            TargetImage={'Bytes': tgt.read()},
            SimilarityThreshold=70,
        )
    if response['FaceMatches']:
        return response['FaceMatches'][0]['Similarity']   # 0-100
    return 0.0

TODO (Azure Face API):
    from azure.cognitiveservices.vision.face import FaceClient
    # ... see Azure docs for detect + verify flow
"""

import logging
import random

logger = logging.getLogger(__name__)


def compare_faces(id_image_path: str, selfie_path: str) -> float:
    """
    Compare the face on an ID card against a selfie.

    Args:
        id_image_path: Path to the ID card image (front).
        selfie_path:   Path to the live selfie image.

    Returns:
        Confidence score 0.0–100.0 (higher = more similar).
        Returns 0.0 if no face is detected in either image.
    """
    logger.info(
        "Face comparison (mock): id=%s selfie=%s", id_image_path, selfie_path
    )

    # -----------------------------------------------------------------
    # MOCK IMPLEMENTATION
    # Returns a realistic confidence in the 88-97 range to simulate
    # a genuine match. Replace with real API call in production.
    # -----------------------------------------------------------------
    return round(random.uniform(88.0, 97.0), 2)
