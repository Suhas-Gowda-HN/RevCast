from typing import List, Dict, Any, Optional
from pydantic import BaseModel
from datetime import datetime

class QualityCheckItem(BaseModel):
    name: str
    passed: bool
    message: str
    details: Optional[Any] = None

class QualityReport(BaseModel):
    passed: bool
    n_rows_raw: int
    n_rows_clean: int
    freq_detected: str
    has_gaps: bool
    gaps: List[str]
    outlier_count: int
    outlier_indices: List[int]
    negative_revenue_count: int
    checks: List[QualityCheckItem]

class SchemaInfo(BaseModel):
    date_col: str
    revenue_col: str
    series_id_col: Optional[str] = None
    driver_cols: List[str] = []
    currency_symbol: str = "₹"

class DatasetOut(BaseModel):
    id: str
    user_id: str
    name: str
    persona: Optional[str] = None
    n_rows: int
    freq: str
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    schema_info: Optional[SchemaInfo] = None
    quality_report: Optional[QualityReport] = None
    created_at: datetime

    class Config:
        from_attributes = True

class ColumnMappingRequest(BaseModel):
    date_col: str
    revenue_col: str
    series_id_col: Optional[str] = None
    driver_cols: List[str] = []
    currency_symbol: Optional[str] = "₹"
    outlier_action: Optional[str] = "keep" # "keep" or "winsorize"
    fill_gaps: Optional[bool] = True
