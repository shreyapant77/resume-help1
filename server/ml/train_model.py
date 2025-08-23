import sys
import json
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import accuracy_score, classification_report
import pickle
import os

def load_and_preprocess_data(csv_path):
    """Load and preprocess the training dataset."""
    try:
        df = pd.read_csv(csv_path)
        
        # Ensure required columns exist
        required_columns = ['resume_text', 'hiring_decision']
        for col in required_columns:
            if col not in df.columns:
                # Try alternative column names
                alternatives = {
                    'resume_text': ['resume', 'content', 'text', 'resume_content'],
                    'hiring_decision': ['decision', 'outcome', 'result', 'selected']
                }
                
                found = False
                for alt in alternatives.get(col, []):
                    if alt in df.columns:
                        df[col] = df[alt]
                        found = True
                        break
                
                if not found:
                    raise ValueError(f"Required column '{col}' not found in dataset")
        
        # Clean and prepare data
        df = df.dropna(subset=['resume_text', 'hiring_decision'])
        
        # Standardize hiring decisions
        df['hiring_decision'] = df['hiring_decision'].apply(lambda x: 
            1 if str(x).lower() in ['selected', 'hired', 'accepted', '1', 'yes', 'true'] else 0
        )
        
        return df
        
    except Exception as e:
        raise Exception(f"Error loading dataset: {str(e)}")

def extract_features(df):
    """Extract features from resume text."""
    # Text vectorization
    vectorizer = TfidfVectorizer(
        max_features=1000,
        stop_words='english',
        ngram_range=(1, 2)
    )
    
    text_features = vectorizer.fit_transform(df['resume_text'])
    
    # Additional feature engineering could be added here
    # (e.g., experience years, education level, skills count)
    
    return text_features, vectorizer

def train_model(csv_path):
    """Train the machine learning model."""
    # Load data
    df = load_and_preprocess_data(csv_path)
    
    # Extract features
    X, vectorizer = extract_features(df)
    y = df['hiring_decision']
    
    # Split data
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    
    # Train model
    model = RandomForestClassifier(
        n_estimators=100,
        random_state=42,
        class_weight='balanced'
    )
    
    model.fit(X_train, y_train)
    
    # Evaluate model
    y_pred = model.predict(X_test)
    accuracy = accuracy_score(y_test, y_pred)
    
    # Save model and vectorizer
    model_dir = 'server/ml/models'
    os.makedirs(model_dir, exist_ok=True)
    
    with open(f'{model_dir}/model.pkl', 'wb') as f:
        pickle.dump(model, f)
    
    with open(f'{model_dir}/vectorizer.pkl', 'wb') as f:
        pickle.dump(vectorizer, f)
    
    return {
        'accuracy': round(accuracy * 100, 2),
        'samples_trained': len(df),
        'features_extracted': X.shape[1],
        'model_saved': True
    }

def main():
    try:
        if len(sys.argv) < 2:
            raise ValueError("Dataset file path is required")
        
        csv_path = sys.argv[1]
        
        if not os.path.exists(csv_path):
            raise ValueError(f"Dataset file not found: {csv_path}")
        
        # Train the model
        result = train_model(csv_path)
        
        # Output result as JSON
        print(json.dumps(result))
        
    except Exception as e:
        print(json.dumps({'error': str(e)}), file=sys.stderr)
        sys.exit(1)

if __name__ == '__main__':
    main()
