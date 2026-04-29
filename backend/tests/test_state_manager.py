from datetime import date


def test_get_current_race_returns_next_upcoming_race(monkeypatch):
    import state_manager
    monkeypatch.setattr(
        state_manager,
        "date",
        type("FakeDate", (), {
            "today": staticmethod(lambda: date(2026, 4, 30)),
            "fromisoformat": staticmethod(date.fromisoformat),
        })(),
    )
    race = state_manager.get_current_race()
    assert race is not None
    # On 2026-04-30, round 5 (Chinese GP, 2026-04-26) is past;
    # round 6 (Miami GP, 2026-05-01) is the next upcoming race
    assert race["round"] == 6


def test_get_current_race_falls_back_to_last_race_when_season_over(monkeypatch):
    import state_manager
    from calendar_2026 import CALENDAR_2026
    monkeypatch.setattr(
        state_manager,
        "date",
        type("FakeDate", (), {
            "today": staticmethod(lambda: date(2027, 1, 1)),
            "fromisoformat": staticmethod(date.fromisoformat),
        })(),
    )
    race = state_manager.get_current_race()
    assert race is not None
    assert race["round"] == CALENDAR_2026[-1]["round"]
