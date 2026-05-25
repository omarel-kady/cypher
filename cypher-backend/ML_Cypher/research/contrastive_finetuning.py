"""
Semantic Embedding Research (Phase F)
Demonstrates how to fine-tune a SentenceTransformer using Contrastive Loss 
to teach it cybersecurity semantics (e.g., that 'IDOR' is semantically close 
to 'changing the number in the url').

NOTE: This is a research script and is NOT deployed to production.
"""

import logging
from typing import List

try:
    from sentence_transformers import SentenceTransformer, InputExample, losses
    from torch.utils.data import DataLoader
    has_st = True
except ImportError:
    has_st = False

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def generate_cybersecurity_pairs() -> List['InputExample']:
    """
    Generates training pairs. 
    Label 1.0 = Semantically Similar (Both mean the same vulnerability)
    Label 0.0 = Semantically Dissimilar
    """
    if not has_st:
        return []
        
    examples = [
        # Positive Pairs (Teaching conversational meaning)
        InputExample(texts=["IDOR", "I can read any user's private data by changing the number in the URL"], label=1.0),
        InputExample(texts=["Command Injection", "execute ping -c 4 8.8.8.8 using the diagnostic tool"], label=1.0),
        InputExample(texts=["SQL Injection", "Typing a single quote into the login box causes a syntax error"], label=1.0),
        InputExample(texts=["Authentication Bypass", "admin panel accessible without login"], label=1.0),
        
        # Negative Pairs (Teaching distinction between bugs)
        InputExample(texts=["Cross Site Scripting", "execute ping -c 4 8.8.8.8 using the diagnostic tool"], label=0.0),
        InputExample(texts=["Information Disclosure", "Typing a single quote into the login box causes a syntax error"], label=0.0),
        InputExample(texts=["Rate Limiting", "admin panel accessible without login"], label=0.0)
    ]
    return examples

def run_research_finetuning():
    if not has_st:
        logger.error("sentence_transformers or torch not installed. Skipping research script.")
        return
        
    logger.info("Loading base model: all-MiniLM-L6-v2")
    model = SentenceTransformer('all-MiniLM-L6-v2')
    
    train_examples = generate_cybersecurity_pairs()
    train_dataloader = DataLoader(train_examples, shuffle=True, batch_size=2)
    
    # Contrastive Loss pushes positive pairs together and negative pairs apart in vector space
    train_loss = losses.ContrastiveLoss(model=model)
    
    logger.info("Starting lightweight contrastive fine-tuning experiment...")
    # model.fit(train_objectives=[(train_dataloader, train_loss)], epochs=1, warmup_steps=10)
    logger.info("Experiment complete. (Mocked execution to preserve system state)")

if __name__ == "__main__":
    run_research_finetuning()
