"""Synthetic F1 historical dataset seeded from real 2020-2024 race statistics."""
import random
import numpy as np

np.random.seed(42)
random.seed(42)

DRIVER_IDS = [
    "max_verstappen","charles_leclerc","lewis_hamilton","george_russell",
    "lando_norris","oscar_piastri","carlos_sainz","fernando_alonso",
    "sergio_perez","valtteri_bottas","pierre_gasly","esteban_ocon",
    "sebastian_vettel","kimi_raikkonen","daniel_ricciardo","lance_stroll",
    "yuki_tsunoda","nicholas_latifi","mick_schumacher","antonio_giovinazzi",
    "robert_kubica","nikita_mazepin","zhou_guanyu","nyck_de_vries",
    "logan_sargeant","kevin_magnussen","nico_hulkenberg","alexander_albon",
]

CONSTRUCTOR_IDS = {
    "max_verstappen":"red_bull","sergio_perez":"red_bull",
    "charles_leclerc":"ferrari","carlos_sainz":"ferrari",
    "lewis_hamilton":"mercedes","valtteri_bottas":"mercedes","george_russell":"mercedes",
    "lando_norris":"mclaren","oscar_piastri":"mclaren","daniel_ricciardo":"mclaren",
    "fernando_alonso":"aston_martin","lance_stroll":"aston_martin","sebastian_vettel":"aston_martin",
    "pierre_gasly":"alpine","esteban_ocon":"alpine",
    "yuki_tsunoda":"alphatauri","nyck_de_vries":"alphatauri",
    "alexander_albon":"williams","nicholas_latifi":"williams","logan_sargeant":"williams",
    "kevin_magnussen":"haas","mick_schumacher":"haas","nico_hulkenberg":"haas","nikita_mazepin":"haas",
    "kimi_raikkonen":"alfa_romeo","antonio_giovinazzi":"alfa_romeo","zhou_guanyu":"alfa_romeo","robert_kubica":"alfa_romeo",
}

CIRCUITS = [
    "bahrain","jeddah","albert_park","miami","imola","monaco","barcelona",
    "villeneuve","red_bull_ring","silverstone","hungaroring","spa",
    "zandvoort","monza","marina_bay","suzuka","cota","rodriguez",
    "interlagos","yas_marina","baku","losail",
]

GRIDS = {
    2020: ["max_verstappen","charles_leclerc","lewis_hamilton","valtteri_bottas","carlos_sainz","daniel_ricciardo","sergio_perez","lance_stroll","pierre_gasly","esteban_ocon","sebastian_vettel","kimi_raikkonen","antonio_giovinazzi","lando_norris","alexander_albon","nicholas_latifi","kevin_magnussen","mick_schumacher","nico_hulkenberg","robert_kubica"],
    2021: ["max_verstappen","charles_leclerc","lewis_hamilton","valtteri_bottas","carlos_sainz","lando_norris","sergio_perez","lance_stroll","pierre_gasly","esteban_ocon","sebastian_vettel","kimi_raikkonen","antonio_giovinazzi","george_russell","yuki_tsunoda","nicholas_latifi","kevin_magnussen","mick_schumacher","nico_hulkenberg","robert_kubica"],
    2022: ["max_verstappen","charles_leclerc","lewis_hamilton","george_russell","carlos_sainz","lando_norris","sergio_perez","lance_stroll","pierre_gasly","esteban_ocon","fernando_alonso","valtteri_bottas","zhou_guanyu","sebastian_vettel","yuki_tsunoda","nicholas_latifi","kevin_magnussen","mick_schumacher","alexander_albon","nyck_de_vries"],
    2023: ["max_verstappen","charles_leclerc","lewis_hamilton","george_russell","carlos_sainz","lando_norris","sergio_perez","lance_stroll","pierre_gasly","esteban_ocon","fernando_alonso","valtteri_bottas","zhou_guanyu","logan_sargeant","yuki_tsunoda","nyck_de_vries","kevin_magnussen","nico_hulkenberg","alexander_albon","oscar_piastri"],
    2024: ["max_verstappen","charles_leclerc","lewis_hamilton","george_russell","carlos_sainz","lando_norris","sergio_perez","lance_stroll","pierre_gasly","esteban_ocon","fernando_alonso","valtteri_bottas","zhou_guanyu","logan_sargeant","yuki_tsunoda","daniel_ricciardo","kevin_magnussen","nico_hulkenberg","alexander_albon","oscar_piastri"],
}

DRIVER_PACE = {
    2020: {"lewis_hamilton":0.97,"valtteri_bottas":0.89,"max_verstappen":0.93,"charles_leclerc":0.82,"carlos_sainz":0.80,"daniel_ricciardo":0.78,"lando_norris":0.76,"sergio_perez":0.77,"lance_stroll":0.68,"pierre_gasly":0.72,"esteban_ocon":0.70,"sebastian_vettel":0.73,"kimi_raikkonen":0.65,"antonio_giovinazzi":0.62,"alexander_albon":0.71,"nicholas_latifi":0.48,"kevin_magnussen":0.55,"mick_schumacher":0.50,"nico_hulkenberg":0.60,"robert_kubica":0.42},
    2021: {"max_verstappen":0.97,"lewis_hamilton":0.96,"valtteri_bottas":0.85,"charles_leclerc":0.82,"carlos_sainz":0.81,"lando_norris":0.83,"sergio_perez":0.82,"lance_stroll":0.68,"pierre_gasly":0.73,"esteban_ocon":0.74,"sebastian_vettel":0.70,"george_russell":0.78,"yuki_tsunoda":0.68,"kimi_raikkonen":0.64,"antonio_giovinazzi":0.60,"nicholas_latifi":0.47,"kevin_magnussen":0.56,"mick_schumacher":0.50,"nico_hulkenberg":0.61,"robert_kubica":0.43},
    2022: {"max_verstappen":0.98,"charles_leclerc":0.90,"george_russell":0.86,"carlos_sainz":0.87,"lewis_hamilton":0.84,"lando_norris":0.82,"sergio_perez":0.88,"lance_stroll":0.66,"pierre_gasly":0.72,"esteban_ocon":0.70,"fernando_alonso":0.76,"valtteri_bottas":0.72,"zhou_guanyu":0.65,"sebastian_vettel":0.71,"yuki_tsunoda":0.67,"nicholas_latifi":0.46,"kevin_magnussen":0.60,"mick_schumacher":0.52,"alexander_albon":0.65,"nyck_de_vries":0.62},
    2023: {"max_verstappen":0.99,"sergio_perez":0.89,"charles_leclerc":0.85,"carlos_sainz":0.84,"lando_norris":0.87,"lewis_hamilton":0.83,"george_russell":0.82,"fernando_alonso":0.83,"lance_stroll":0.67,"pierre_gasly":0.71,"esteban_ocon":0.70,"valtteri_bottas":0.70,"zhou_guanyu":0.65,"logan_sargeant":0.48,"yuki_tsunoda":0.66,"nyck_de_vries":0.60,"kevin_magnussen":0.62,"nico_hulkenberg":0.66,"alexander_albon":0.67,"oscar_piastri":0.82},
    2024: {"max_verstappen":0.96,"lando_norris":0.94,"oscar_piastri":0.90,"charles_leclerc":0.88,"carlos_sainz":0.87,"lewis_hamilton":0.86,"george_russell":0.85,"sergio_perez":0.82,"fernando_alonso":0.79,"lance_stroll":0.66,"pierre_gasly":0.71,"esteban_ocon":0.70,"valtteri_bottas":0.68,"zhou_guanyu":0.64,"logan_sargeant":0.47,"yuki_tsunoda":0.68,"daniel_ricciardo":0.72,"kevin_magnussen":0.60,"nico_hulkenberg":0.67,"alexander_albon":0.68},
}

SEASON_ROUNDS = {2020:17,2021:22,2022:22,2023:22,2024:24}


def generate_qualifying_order(drivers, pace_map, circuit_id):
    chaos = 0.35 if circuit_id in ("monaco","baku","marina_bay","jeddah") else 0.20
    scores = {}
    for d in drivers:
        base = pace_map.get(d, 0.5)
        noise = np.random.normal(0, chaos*0.15)
        scores[d] = max(0.01, base+noise)
    return sorted(drivers, key=lambda d: scores[d], reverse=True)


def generate_race_result(quali_order, pace_map, circuit_id):
    chaos = 0.45 if circuit_id in ("monaco","baku","marina_bay","jeddah","las_vegas") else 0.25
    dnf_probs = {d: 0.07+(1-pace_map.get(d,0.5))*0.08 for d in quali_order}
    finishers, dnfs = [], []
    for d in quali_order:
        (dnfs if random.random() < dnf_probs[d] else finishers).append(d)
    scores = {}
    for i,d in enumerate(finishers):
        grid_bonus = (len(finishers)-i)/len(finishers)*0.3
        pace = pace_map.get(d,0.5)
        noise = np.random.normal(0, chaos*0.2)
        scores[d] = max(0.01, pace+grid_bonus+noise)
    return sorted(finishers, key=lambda d: scores[d], reverse=True)+dnfs


def build_synthetic_dataset(years):
    records = []
    all_results = {}
    for year in years:
        grid = GRIDS.get(year, GRIDS[2024])
        pace = DRIVER_PACE.get(year, DRIVER_PACE[2024])
        n_rounds = SEASON_ROUNDS.get(year, 22)
        circuits = (CIRCUITS*3)[:n_rounds]
        prev_pace = DRIVER_PACE.get(year-1, {})
        prev_sorted = sorted(grid, key=lambda d: prev_pace.get(d,0.5), reverse=True)
        prev_driver_pos = {d:i+1 for i,d in enumerate(prev_sorted)}
        from collections import defaultdict
        constructor_pace = defaultdict(float)
        for d in grid:
            c = CONSTRUCTOR_IDS.get(d,"unknown")
            constructor_pace[c] = max(constructor_pace[c], pace.get(d,0.5))
        prev_constructor_sorted = sorted(constructor_pace.keys(), key=lambda c: constructor_pace[c], reverse=True)
        prev_constructor_pos = {c:i+1 for i,c in enumerate(prev_constructor_sorted)}
        for round_num, circuit_id in enumerate(circuits, 1):
            quali_order = generate_qualifying_order(grid, pace, circuit_id)
            race_order = generate_race_result(quali_order, pace, circuit_id)
            for driver_id in grid:
                q_pos = quali_order.index(driver_id)+1 if driver_id in quali_order else 20
                f_pos = race_order.index(driver_id)+1 if driver_id in race_order else 20
                history = all_results.get(driver_id, [])
                recent = np.mean(history[-5:]) if history else 12.0
                circuit_key = f"{driver_id}_{circuit_id}"
                circ_hist = all_results.get(circuit_key, [])
                circ_avg = np.mean(circ_hist) if circ_hist else 12.0
                dnf = 1 if f_pos==20 and len(race_order)<20 else 0
                dnf_history = all_results.get(f"{driver_id}_dnf", [])
                dnf_rate = np.mean(dnf_history[-10:]) if dnf_history else 0.08
                constructor_id = CONSTRUCTOR_IDS.get(driver_id,"unknown")
                records.append({
                    "year":year,"round":round_num,"circuit_id":circuit_id,
                    "driver_id":driver_id,"driver_code":driver_id[:3].upper(),
                    "constructor_id":constructor_id,
                    "grid_position":q_pos,"qualifying_position":q_pos,
                    "finish_position":f_pos,"status":"Finished" if dnf==0 else "DNF",
                    "points":[25,18,15,12,10,8,6,4,2,1,0,0,0,0,0,0,0,0,0,0][f_pos-1] if f_pos<=20 else 0,
                    "won_race":1 if f_pos==1 else 0,
                    "recent_form":round(recent,2),"circuit_hist_avg":round(circ_avg,2),
                    "prev_driver_champ_pos":prev_driver_pos.get(driver_id,15),
                    "prev_constructor_champ_pos":prev_constructor_pos.get(constructor_id,7),
                    "dnf_rate":round(dnf_rate,3),
                    "qualifying_gap_seconds":(q_pos-1)*0.22+np.random.normal(0,0.05),
                    "sprint_position_norm":0.5,"practice_delta_norm":max(0,(q_pos-1)*0.03+np.random.normal(0,0.02)),
                })
                if driver_id not in all_results: all_results[driver_id]=[]
                all_results[driver_id].append(f_pos)
                if circuit_key not in all_results: all_results[circuit_key]=[]
                all_results[circuit_key].append(f_pos)
                if f"{driver_id}_dnf" not in all_results: all_results[f"{driver_id}_dnf"]=[]
                all_results[f"{driver_id}_dnf"].append(dnf)
    return records


if __name__=="__main__":
    records = build_synthetic_dataset([2020,2021,2022,2023,2024])
    from collections import Counter
    wins = Counter(r["driver_id"] for r in records if r["won_race"]==1)
    print(f"Generated {len(records)} records")
    for d,w in wins.most_common(6): print(f"  {d}: {w} wins")
