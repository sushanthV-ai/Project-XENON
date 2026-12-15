"""FastAPI entry point, 5-chapter Bengaluru story state, rewards, and WebSocket server."""

import asyncio
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
from dataclasses import asdict, dataclass, field
from pathlib import Path
import random
import sys
import time
from typing import Any

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.services.openvino_service import OpenVINOService


def _resolve_base_dir() -> Path:
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return Path(sys._MEIPASS)
    return Path(__file__).resolve().parents[2]


BASE_DIR = _resolve_base_dir()
MODELS_DIR = BASE_DIR / "backend" / "models" if (BASE_DIR / "backend" / "models").exists() else Path(__file__).resolve().parents[1] / "models"
FRONTEND_DIR = BASE_DIR / "frontend"
TICK_INTERVAL_SECONDS = 0.5  # 2 Hz telemetry loop; 3D render/physics runs at 60 FPS on client


CHAPTER_META: dict[int, dict[str, Any]] = {
    1: {
        "title": "Chapter 1: Silk Board Gridlock",
        "role": "Bengaluru Traffic Police",
        "vehicle": "Traffic Police Patrol Bike",
        "objective": "Clear 4 jammed intersections around Silk Board & ORR.",
        "target_count": 4,
        "time_of_day": "08:30 AM • Morning Rush",
        "story_hook": "Silk Board & ORR are deadlocked. Hop on your patrol bike and restore traffic flow!",
        "speaker": "Inspector Kavya (BTP Control)",
        "avatar": "BTP",
        "dispatch_start": "Unit 104, Silk Board & ORR are at 85% gridlock! Direct traffic at all 4 junctions ASAP.",
        "dispatch_mid": "Halfway clear! Commuters are moving again—head to the remaining chokepoints.",
        "dispatch_complete": "Outstanding work! Outer Ring Road is flowing smoothly again.",
        "badge": "Silk Board Tamer",
        "synergy_action": "optimize_traffic",
        "impact_metric": "traffic",
        "impact_label": "Traffic Congestion",
    },
    2: {
        "title": "Chapter 2: Majestic to Whitefield",
        "role": "BMTC Volvo Bus Driver",
        "vehicle": "BMTC Volvo AC Bus",
        "objective": "Drive Express Vajra via Intel ORR & CMRIT to Whitefield (4 stops).",
        "target_count": 4,
        "time_of_day": "12:15 PM • Golden Mid-Day",
        "story_hook": "Techies and students are waiting from Majestic to Whitefield. Run the Vajra AC express!",
        "speaker": "Depot Chief Ramesh (BMTC)",
        "avatar": "BMTC",
        "dispatch_start": "Vajra-335E cleared for departure! Board Majestic commuters and run past Intel ORR & CMRIT.",
        "dispatch_mid": "Intel ORR stop served! CMRIT Campus and Whitefield Depot are next on your express route.",
        "dispatch_complete": "Right on schedule! Every commuter reached Whitefield safely.",
        "badge": "Vajra Express",
        "synergy_action": "optimize_traffic",
        "impact_metric": "happiness",
        "impact_label": "City Happiness",
    },
    3: {
        "title": "Chapter 3: Bellandur Monsoon Rescue",
        "role": "BBMP Flood Responder",
        "vehicle": "BBMP Flood Rescue 4x4",
        "objective": "Pump floodwater & rescue citizens across 4 Bellandur chokepoints.",
        "target_count": 4,
        "time_of_day": "04:40 PM • Monsoon Storm",
        "story_hook": "A sudden cloudburst hit Bellandur! Smart storm drains are choked and roads are flooding.",
        "speaker": "Dr. Meera (BBMP Disaster Cell)",
        "avatar": "BBMP",
        "dispatch_start": "Cloudburst alert over Bellandur! Deploy your 4x4, pump flooded drains, and clear underpasses.",
        "dispatch_mid": "Water levels are dropping near Ecospace! Keep pumping the remaining flooded drains.",
        "dispatch_complete": "Flood surge contained! Bellandur and Sarjapur corridors are safe.",
        "badge": "Monsoon Hero",
        "synergy_action": "build_drainage",
        "impact_metric": "flood_risk",
        "impact_label": "Flood Risk",
    },
    4: {
        "title": "Chapter 4: Cauvery Smart Grid",
        "role": "BWSSB Water Engineer",
        "vehicle": "BWSSB Water Tanker",
        "objective": "Repair 4 leaking mains & balance water pressure across wards.",
        "target_count": 4,
        "time_of_day": "05:55 PM • Crisp Evening",
        "story_hook": "Cauvery pipeline pressure dropped across North and South wards. Seal leaks and restore supply!",
        "speaker": "Chief Eng. Arjun (BWSSB)",
        "avatar": "BWSSB",
        "dispatch_start": "Critical pressure drop from Malleshwaram to Jayanagar! Seal leaking valves and supply dry tanks.",
        "dispatch_mid": "North wards stabilized! Head south to Jayanagar 4th Block to balance the grid.",
        "dispatch_complete": "Water pressure restored city-wide! Zero dry taps tonight.",
        "badge": "Cauvery Saver",
        "synergy_action": "conserve_water",
        "impact_metric": "water_scarcity",
        "impact_label": "Water Scarcity",
    },
    5: {
        "title": "Chapter 5: Clean Bengaluru Night Ops",
        "role": "BBMP Smart Waste Marshal",
        "vehicle": "BBMP EV Waste Truck",
        "objective": "Sweep 4 overflowing hubs & deliver to E-City Recycling Plant.",
        "target_count": 4,
        "time_of_day": "09:30 PM • City Night Ops",
        "story_hook": "Final shift! Clear KR Market to Electronic City with your zero-emission EV compactor.",
        "speaker": "Commissioner Rao (BBMP Green)",
        "avatar": "GREEN",
        "dispatch_start": "Final night sweep! Collect overflowing market waste and bring Namma Bengaluru to 100% clean.",
        "dispatch_mid": "Markets are spotless! Finish the sweep at Electronic City Recycling Hub.",
        "dispatch_complete": "Namma Bengaluru shines! You've earned the Smart City Crown!",
        "badge": "Zero-Waste Champion",
        "synergy_action": "clear_waste",
        "impact_metric": "waste_backlog",
        "impact_label": "Waste Backlog",
    },
}


def _clamp(value: float, low: float = 0.0, high: float = 1.0) -> float:
    return max(low, min(high, value))


def _compute_rank(stars_total: int, score: int) -> str:
    if stars_total >= 12 or score >= 5500:
        return "Bengaluru Legend"
    if stars_total >= 7 or score >= 3200:
        return "Metro Guardian"
    if stars_total >= 3 or score >= 1400:
        return "Ward Responder"
    return "Rookie Volunteer"


@dataclass
class GameState:
    """Mutable real-time state for Project XENON's 5-chapter Bengaluru story."""

    tick: int = 0
    paused: bool = False
    free_roam: bool = False
    chapter: int = 1
    chapter_progress: int = 0
    chapter_target: int = 4
    chapters_completed: list[int] = field(default_factory=list)
    score: int = 0
    budget: int = 1200
    happiness: float = 0.78
    traffic: float = 0.75
    flood_risk: float = 0.25
    water_scarcity: float = 0.25
    waste_backlog: float = 0.25
    rainfall: float = 0.15

    # Pillar 6: Progression, Stars, Badges & Rewards
    chapter_elapsed_sec: float = 0.0
    combo_streak: int = 0
    ai_synergy_count: int = 0
    chapter_stars: dict[int, int] = field(default_factory=dict)
    civic_rank: str = "Rookie Volunteer"
    badges: list[str] = field(default_factory=list)
    last_reward_event: dict[str, Any] = field(default_factory=dict)
    chapter_summary: dict[str, Any] | None = None
    avg_inference_ms: float = 0.0

    # Internal tracking
    _chapter_start_ts: float = field(default_factory=time.monotonic, repr=False)
    _chapter_start_metrics: dict[str, float] = field(default_factory=dict, repr=False)
    _chapter_base_pts: int = field(default=0, repr=False)
    _chapter_synergy_pts: int = field(default=0, repr=False)
    _reward_seq: int = field(default=0, repr=False)
    _infer_sum: float = field(default=0.0, repr=False)
    _infer_count: int = field(default=0, repr=False)

    last_event: str = "Chapter 1 started: Clear Silk Board gridlock!"
    ai_prediction: dict[str, Any] = field(default_factory=dict)

    def record_inference(self, pred: dict[str, Any]) -> None:
        self.ai_prediction = pred
        ms = pred.get("inference_ms")
        if isinstance(ms, (int, float)):
            self._infer_sum += float(ms)
            self._infer_count += 1
            self.avg_inference_ms = round(self._infer_sum / self._infer_count, 3)

    def start_chapter(self, chapter_num: int) -> str:
        chapter_num = max(1, min(5, chapter_num))
        self.chapter = chapter_num
        self.chapter_progress = 0
        self.chapter_target = CHAPTER_META[chapter_num]["target_count"]
        self.paused = False
        self.free_roam = False
        self.chapter_elapsed_sec = 0.0
        self._chapter_start_ts = time.monotonic()
        self._chapter_base_pts = 0
        self._chapter_synergy_pts = 0
        self.chapter_summary = None

        presets = {
            1: (0.85, 0.20, 0.20, 0.25, 0.08),
            2: (0.62, 0.22, 0.22, 0.28, 0.12),
            3: (0.45, 0.88, 0.15, 0.35, 0.88),
            4: (0.35, 0.15, 0.88, 0.28, 0.05),
            5: (0.28, 0.22, 0.22, 0.88, 0.15),
        }
        t, f, w, ws, r = presets[chapter_num]
        self.traffic, self.flood_risk, self.water_scarcity, self.waste_backlog, self.rainfall = (
            t,
            f,
            w,
            ws,
            r,
        )
        stress = (t + f + w + ws) / 4.0
        self.happiness = _clamp(1.0 - stress * 0.72)
        self._chapter_start_metrics = {
            "traffic": self.traffic,
            "flood_risk": self.flood_risk,
            "water_scarcity": self.water_scarcity,
            "waste_backlog": self.waste_backlog,
            "happiness": self.happiness,
        }
        self.last_event = f"{CHAPTER_META[chapter_num]['title']} — {CHAPTER_META[chapter_num]['objective']}"
        return self.last_event

    def reset(self) -> None:
        self.tick = 0
        self.score = 0
        self.budget = 1200
        self.combo_streak = 0
        self.ai_synergy_count = 0
        self.chapters_completed = []
        self.chapter_stars = {}
        self.badges = []
        self.civic_rank = "Rookie Volunteer"
        self.last_reward_event = {}
        self.start_chapter(1)

    def step_environment(self) -> None:
        """Advance Bengaluru urban dynamics by one simulation tick."""
        self.tick += 1
        self.chapter_elapsed_sec = round(time.monotonic() - self._chapter_start_ts, 1)

        if self.chapter == 3:
            self.rainfall = _clamp(self.rainfall + random.uniform(-0.025, 0.03), 0.55, 0.98)
        else:
            self.rainfall = _clamp(self.rainfall + random.uniform(-0.03, 0.03), 0.02, 0.45)

        self.traffic = _clamp(self.traffic + random.uniform(-0.012, 0.02))
        self.flood_risk = _clamp(
            self.flood_risk + (0.025 * self.rainfall) + random.uniform(-0.012, 0.012)
        )
        self.water_scarcity = _clamp(
            self.water_scarcity + (0.018 * (1.0 - self.rainfall)) + random.uniform(-0.012, 0.012)
        )
        self.waste_backlog = _clamp(self.waste_backlog + random.uniform(-0.008, 0.016))

        stress = (self.traffic + self.flood_risk + self.water_scarcity + self.waste_backlog) / 4.0
        self.happiness = _clamp(1.0 - stress * 0.78)

    def apply_action(self, action: str, payload: dict[str, Any] | None = None) -> str:
        """Process player actions, chapter completions, rewards, and replays."""
        payload = payload or {}

        if action == "toggle_pause":
            self.paused = not self.paused
            self.last_event = "Simulation paused." if self.paused else "Simulation resumed."
            return self.last_event

        if action in ("reset", "new_game_plus"):
            self.reset()
            if action == "new_game_plus":
                self.last_event = "New Game+ started! Beat your 15-star Bengaluru record."
            return self.last_event

        if action == "free_roam":
            self.free_roam = True
            self.chapter_summary = None
            self.paused = False
            self.last_event = "Free Roam active! Explore all of Namma Bengaluru."
            return self.last_event

        if action == "select_chapter":
            ch = int(payload.get("chapter", 1))
            return self.start_chapter(ch)

        if action == "replay_chapter":
            return self.start_chapter(self.chapter)

        if action == "next_chapter":
            nxt = 1 if self.chapter >= 5 else self.chapter + 1
            return self.start_chapter(nxt)

        if action == "complete_objective":
            if self.chapter_progress < self.chapter_target:
                self.chapter_progress += 1
                self.combo_streak += 1
                base_pts = 250
                self.score += base_pts
                self._chapter_base_pts += base_pts
                self.budget += 150

                meta = CHAPTER_META[self.chapter]
                # Check OpenVINO AI Synergy bonus
                rec_action = self.ai_prediction.get("recommended_action")
                synergy_pts = 0
                if rec_action == meta["synergy_action"] or (
                    self.ai_prediction.get("urgency_scores", {}).get(meta["synergy_action"], 0.0) >= 0.70
                ):
                    synergy_pts = 100
                    self.score += synergy_pts
                    self._chapter_synergy_pts += synergy_pts
                    self.ai_synergy_count += 1

                if self.chapter == 1:
                    self.traffic = _clamp(self.traffic - 0.19)
                elif self.chapter == 2:
                    self.traffic = _clamp(self.traffic - 0.12)
                    self.happiness = _clamp(self.happiness + 0.07)
                elif self.chapter == 3:
                    self.flood_risk = _clamp(self.flood_risk - 0.21)
                elif self.chapter == 4:
                    self.water_scarcity = _clamp(self.water_scarcity - 0.21)
                elif self.chapter == 5:
                    self.waste_backlog = _clamp(self.waste_backlog - 0.21)

                self._reward_seq += 1
                self.last_reward_event = {
                    "seq": self._reward_seq,
                    "base": base_pts,
                    "synergy": synergy_pts,
                    "progress": self.chapter_progress,
                    "target": self.chapter_target,
                }

                if self.chapter_progress >= self.chapter_target:
                    self.chapter_elapsed_sec = round(time.monotonic() - self._chapter_start_ts, 1)
                    speed_bonus = max(50, int(max(0.0, 180.0 - self.chapter_elapsed_sec) * 2.5))
                    self.score += speed_bonus

                    # 1 to 3 stars based on completion speed + city happiness
                    if self.chapter_elapsed_sec <= 95.0 and self.happiness >= 0.50:
                        stars = 3
                    elif self.chapter_elapsed_sec <= 165.0:
                        stars = 2
                    else:
                        stars = 1
                    prev_stars = self.chapter_stars.get(self.chapter, 0)
                    self.chapter_stars[self.chapter] = max(prev_stars, stars)

                    if self.chapter not in self.chapters_completed:
                        self.chapters_completed.append(self.chapter)

                    newly_unlocked: list[str] = []
                    badge = meta["badge"]
                    if badge not in self.badges:
                        self.badges.append(badge)
                        newly_unlocked.append(badge)
                    if self.ai_synergy_count >= 3 and "Edge AI Master" not in self.badges:
                        self.badges.append("Edge AI Master")
                        newly_unlocked.append("Edge AI Master")

                    total_stars = sum(self.chapter_stars.values())
                    self.civic_rank = _compute_rank(total_stars, self.score)

                    metric_key = meta["impact_metric"]
                    start_val = self._chapter_start_metrics.get(metric_key, 0.5)
                    end_val = getattr(self, metric_key)
                    delta_pct = round((end_val - start_val) * 100)
                    happy_delta = round((self.happiness - self._chapter_start_metrics.get("happiness", 0.6)) * 100)

                    self.chapter_summary = {
                        "chapter": self.chapter,
                        "title": meta["title"],
                        "stars": stars,
                        "elapsed_sec": self.chapter_elapsed_sec,
                        "base_pts": self._chapter_base_pts,
                        "speed_bonus": speed_bonus,
                        "synergy_bonus": self._chapter_synergy_pts,
                        "new_badges": newly_unlocked,
                        "civic_rank": self.civic_rank,
                        "impact_label": meta["impact_label"],
                        "impact_delta_pct": delta_pct,
                        "happiness_delta_pct": happy_delta,
                        "all_complete": len(self.chapters_completed) >= 5,
                        "total_stars": total_stars,
                    }
                    self.last_event = f"Chapter {self.chapter} Complete! {stars}/3 Stars (+{speed_bonus} speed bonus)"
                else:
                    bonus_note = f" + {synergy_pts} AI Synergy" if synergy_pts else ""
                    self.last_event = (
                        f"Duty {self.chapter_progress}/{self.chapter_target} complete (+{base_pts} pts{bonus_note})"
                    )
            return self.last_event

        if action == "optimize_traffic":
            self.traffic = _clamp(self.traffic - 0.22)
            self.last_event = "AI traffic signals synced (-22% congestion)."
        elif action == "build_drainage":
            self.flood_risk = _clamp(self.flood_risk - 0.25)
            self.last_event = "Smart storm drains opened (-25% flood risk)."
        elif action == "conserve_water":
            self.water_scarcity = _clamp(self.water_scarcity - 0.25)
            self.last_event = "Smart water valves balanced (-25% scarcity)."
        elif action == "clear_waste":
            self.waste_backlog = _clamp(self.waste_backlog - 0.25)
            self.last_event = "Smart waste fleet dispatched (-25% backlog)."
        else:
            return f"Unknown action: {action}"

        return self.last_event

    def to_payload(self) -> dict[str, Any]:
        data = {
            "tick": self.tick,
            "paused": self.paused,
            "free_roam": self.free_roam,
            "chapter": self.chapter,
            "chapter_progress": self.chapter_progress,
            "chapter_target": self.chapter_target,
            "chapters_completed": self.chapters_completed,
            "score": self.score,
            "budget": self.budget,
            "happiness": round(self.happiness, 3),
            "traffic": round(self.traffic, 3),
            "flood_risk": round(self.flood_risk, 3),
            "water_scarcity": round(self.water_scarcity, 3),
            "waste_backlog": round(self.waste_backlog, 3),
            "rainfall": round(self.rainfall, 3),
            "chapter_elapsed_sec": self.chapter_elapsed_sec,
            "combo_streak": self.combo_streak,
            "ai_synergy_count": self.ai_synergy_count,
            "chapter_stars": self.chapter_stars,
            "civic_rank": self.civic_rank,
            "badges": self.badges,
            "last_reward_event": self.last_reward_event,
            "chapter_summary": self.chapter_summary,
            "avg_inference_ms": self.avg_inference_ms,
            "last_event": self.last_event,
            "ai_prediction": self.ai_prediction,
            "chapter_info": CHAPTER_META[self.chapter],
        }
        return data


class ConnectionManager:
    """Manages active WebSocket clients for real-time state streaming."""

    def __init__(self) -> None:
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket) -> None:
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, payload: dict[str, Any]) -> None:
        stale: list[WebSocket] = []
        for connection in self.active_connections:
            try:
                await connection.send_json(payload)
            except Exception:
                stale.append(connection)
        for connection in stale:
            self.disconnect(connection)


game_state = GameState()
manager = ConnectionManager()
ov_service: OpenVINOService | None = None
inference_executor: ThreadPoolExecutor | None = None


async def _run_inference_off_loop() -> dict[str, Any]:
    """Execute OpenVINO CPU inference in a single-worker executor to avoid blocking asyncio."""
    assert ov_service is not None
    assert inference_executor is not None
    loop = asyncio.get_running_loop()
    return await loop.run_in_executor(
        inference_executor,
        ov_service.predict_city_action,
        game_state.traffic,
        game_state.flood_risk,
        game_state.water_scarcity,
        game_state.waste_backlog,
        game_state.rainfall,
    )


async def game_loop() -> None:
    """Background simulation loop streaming state + OpenVINO predictions over WebSocket."""
    while True:
        try:
            if not game_state.paused:
                game_state.step_environment()
                game_state.record_inference(await _run_inference_off_loop())

            if manager.active_connections:
                await manager.broadcast(game_state.to_payload())

            await asyncio.sleep(TICK_INTERVAL_SECONDS)
        except asyncio.CancelledError:
            break
        except Exception as exc:
            game_state.last_event = f"Loop warning: {exc}"
            await asyncio.sleep(TICK_INTERVAL_SECONDS)


@asynccontextmanager
async def lifespan(_: FastAPI):
    global ov_service, inference_executor
    ov_service = OpenVINOService(model_dir=MODELS_DIR, device="CPU")
    inference_executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix="ov-cpu")
    game_state.start_chapter(1)
    game_state.record_inference(await _run_inference_off_loop())
    loop_task = asyncio.create_task(game_loop())
    try:
        yield
    finally:
        loop_task.cancel()
        try:
            await loop_task
        except asyncio.CancelledError:
            pass
        if inference_executor is not None:
            inference_executor.shutdown(wait=False)


app = FastAPI(title="Project XENON API", version="0.4.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health_check() -> dict[str, Any]:
    """Verify the backend and local OpenVINO CPU runtime are online."""
    return {
        "status": "ok",
        "project": "XENON",
        "openvino_device": ov_service.device if ov_service else None,
        "available_devices": ov_service.get_available_devices() if ov_service else [],
    }


@app.get("/api/state")
async def get_state() -> dict[str, Any]:
    """Return the latest game state snapshot."""
    return game_state.to_payload()


@app.websocket("/ws/game")
async def game_websocket(websocket: WebSocket) -> None:
    """Stream real-time game state and receive player actions over WebSocket."""
    await manager.connect(websocket)
    try:
        await websocket.send_json(game_state.to_payload())
        while True:
            message = await websocket.receive_json()
            action = message.get("action")
            if isinstance(action, str):
                game_state.apply_action(action, message)
                game_state.record_inference(await _run_inference_off_loop())
                await manager.broadcast(game_state.to_payload())
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception:
        manager.disconnect(websocket)


if FRONTEND_DIR.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")
