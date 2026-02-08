from sqlalchemy import Column, Integer, String, DateTime
from .database import Base
from datetime import datetime

class Score(Base):
    __tablename__ = "scores"

    id = Column(Integer, primary_key=True, index=True)
    player_name = Column(String, default="Player")
    score = Column(Integer, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
