# Project XENON — Namma Bengaluru 3D

**Intel Game for Good 2026 | Track 1: Gaming for Social Impact (PS01 – Rebuild India: Intelligent Cities)**

A 100% offline, 3D open-world Bengaluru civic simulation game powered by **Intel® OpenVINO™ (`openvino==2026.5.0`, `device="CPU"`)**, a **Python FastAPI + WebSocket** backend, and a **Dual-VBO Instanced WebGL2** browser engine running smoothly at **45–60 FPS** on Intel integrated graphics (tested on Lenovo ThinkPad E480).

---

## 1. Gameplay Demonstration Video

* **Included in Repository:** [Project_XENON_Gameplay_2min.mp4](./Project_XENON_Gameplay_2min.mp4) (`1280×720`, H.264 MP4, `01:34` walkthrough across all 5 Bengaluru chapters).

---

## 2. Hosted Preview & Submission Formats

* **Hosted WebGL2 Preview (GitHub Pages):** `https://sushanthv-ai.github.io/Project-XENON/`
* **Windows Executable Package (`.exe`):** Available in **GitHub Releases (`v1.0.0`)** as `ProjectXENON_Windows_x64.zip` — unzip and double-click `ProjectXENON.exe` (bundles Python, FastAPI, OpenVINO `2026.5.0`, IR model weights, and the 3D frontend).

---

## 3. Complete Local Setup Instructions (Intel AI PC / Windows)

### Option A: One-Click Batch Launcher
1. Clone or download this repository.
2. Double-click `run_xenon.bat` (creates `.venv`, installs `backend/requirements.txt`, starts FastAPI + OpenVINO on `http://127.0.0.1:8000/`, and opens your browser).

### Option B: Manual Terminal Setup
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000
```
Open **`http://127.0.0.1:8000/`** in Chrome or Edge.

### Option C: Build the Standalone Windows `.exe` Yourself
```powershell
cd backend
.\.venv\Scripts\pip.exe install pyinstaller
.\.venv\Scripts\pyinstaller.exe --noconfirm --onedir --name ProjectXENON ^
  --add-data "..\frontend;frontend" ^
  --add-data "models;backend/models" ^
  --collect-all openvino ^
  desktop_launcher.py
```

---

## 4. AI Model, Dependencies & Intel OpenVINO Architecture

* **100% Offline Inference:** Zero external cloud AI APIs or external CDNs.
* **Model:** `XenonCitySimMLP` (`backend/models/city_sim_model.xml` & `.bin`), a compact `5 → 16 → 4` neural network constructed with `openvino.opset13` ([model_builder.py](./backend/app/services/model_builder.py)) that scores real-time urban intervention priorities (`optimize_traffic`, `build_drainage`, `conserve_water`, `clear_waste`).
* **CPU Optimization ([openvino_service.py](./backend/app/services/openvino_service.py)):**
  * Explicit `device="CPU"` with `PERFORMANCE_HINT="LATENCY"`, `NUM_STREAMS="1"`, `INFERENCE_NUM_THREADS="2"`, and `ENABLE_CPU_PINNING="NO"`.
  * Pre-allocated `InferRequest` and NumPy float32 tensor buffer running off the `asyncio` event loop in a dedicated `ThreadPoolExecutor` (`< 1 ms` typical inference latency).
* **Dependencies ([backend/requirements.txt](./backend/requirements.txt)):**
  * `fastapi>=0.115.0`
  * `uvicorn[standard]>=0.32.0`
  * `openvino==2026.5.0`
  * `numpy>=1.26.0`
  * `pydantic>=2.0.0`

---

## 5. The 5 Bengaluru Story Chapters

1. **Chapter 1: Silk Board Gridlock** (*Bengaluru Traffic Police*) — Patrol bike & baton traffic clearing.
2. **Chapter 2: Majestic to Whitefield** (*BMTC Volvo AC Bus Driver*) — Express Vajra route past Cubbon Park, **Intel India ORR Campus**, and **CMRIT Campus**.
3. **Chapter 3: Bellandur Monsoon Rescue** (*BBMP Flood Responder*) — Storm-drain pumping during monsoon cloudburst & lightning.
4. **Chapter 4: Cauvery Smart Grid** (*BWSSB Water Engineer*) — Sealing burst water mains & balancing ward pressure.
5. **Chapter 5: Clean Bengaluru Night Ops** (*BBMP Smart Waste Marshal*) — Night-shift EV waste compactor sweep from KR Market to Electronic City.

### Controls
* `WASD` / `Arrow Keys`: Drive vehicle or walk on foot
* `F`: Enter / Exit vehicle
* `E`: Perform role-specific city duty at objectives
* `H`: Vehicle horn · `R`: Reset · `Space`: Skip intro flyover

---

## 6. Repository Structure

```text
Project-XENON/
├── .agents/rules/offline-ai.md
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI + WebSocket game loop + static mount
│   │   └── services/
│   │       ├── model_builder.py     # Offline OpenVINO opset13 IR generator
│   │       └── openvino_service.py  # CPU-optimized OpenVINO runtime service
│   ├── models/
│   │   ├── city_sim_model.xml       # OpenVINO IR model graph
│   │   └── city_sim_model.bin       # OpenVINO IR weights
│   ├── desktop_launcher.py          # Windows .exe entry point
│   └── requirements.txt
├── frontend/                        # Dual-VBO WebGL2 3D game & procedural atlas
├── docs/                            # GitHub Pages hosted mirror of frontend/
├── Project_XENON_Gameplay_2min.mp4  # Mandatory gameplay demonstration video
├── run_xenon.bat                    # One-click Windows local runner
└── README.md
```
