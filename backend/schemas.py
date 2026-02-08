from pydantic import BaseModel
from datetime import datetime

class ScoreBase(BaseModel):
    score: int
    player_name: str = "Player"

class ScoreCreate(ScoreBase):
    pass

class Score(ScoreBase):
    id: int
    timestamp: datetime

    class Config:
        from_attributes = True
