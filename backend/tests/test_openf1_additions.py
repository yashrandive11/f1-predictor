import pytest
from unittest.mock import AsyncMock, patch

pytestmark = pytest.mark.asyncio


async def test_get_car_positions_returns_latest_per_driver():
    from openf1_client import get_car_positions
    mock_data = [
        {"driver_number": 1, "x": 100.0, "y": 200.0, "date": "2024-01-01T12:00:00"},
        {"driver_number": 1, "x": 110.0, "y": 210.0, "date": "2024-01-01T12:00:01"},
        {"driver_number": 4, "x": 50.0, "y": 80.0, "date": "2024-01-01T12:00:00"},
    ]
    with patch("openf1_client._get", new=AsyncMock(return_value=mock_data)):
        result = await get_car_positions(9999)
    assert len(result) == 2
    driver1 = next(r for r in result if r["driver_number"] == 1)
    assert driver1["x"] == 110.0


async def test_get_car_positions_returns_empty_on_error():
    from openf1_client import get_car_positions
    with patch("openf1_client._get", new=AsyncMock(side_effect=Exception("network"))):
        result = await get_car_positions(9999)
    assert result == []


async def test_get_session_schedule_returns_sessions():
    from openf1_client import get_session_schedule
    mock_data = [
        {"session_key": 1, "session_type": "Race", "circuit_short_name": "Bahrain"},
        {"session_key": 2, "session_type": "Qualifying", "circuit_short_name": "Bahrain"},
    ]
    with patch("openf1_client._get", new=AsyncMock(return_value=mock_data)):
        result = await get_session_schedule(2024, "bahrain")
    assert len(result) == 2


async def test_get_session_schedule_returns_empty_on_error():
    from openf1_client import get_session_schedule
    with patch("openf1_client._get", new=AsyncMock(side_effect=Exception("timeout"))):
        result = await get_session_schedule(2024, "bahrain")
    assert result == []


async def test_get_car_positions_uses_latest_date_not_insertion_order():
    from openf1_client import get_car_positions
    mock_data = [
        {"driver_number": 1, "x": 110.0, "y": 210.0, "date": "2024-01-01T12:00:01"},
        {"driver_number": 1, "x": 100.0, "y": 200.0, "date": "2024-01-01T12:00:00"},
    ]
    with patch("openf1_client._get", new=AsyncMock(return_value=mock_data)):
        result = await get_car_positions(9999)
    driver1 = next(r for r in result if r["driver_number"] == 1)
    assert driver1["x"] == 110.0
