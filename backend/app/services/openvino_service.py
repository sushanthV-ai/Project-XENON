"""Local Intel OpenVINO inference service (100% offline, CPU-optimized)."""

from pathlib import Path
import time
import numpy as np
import openvino as ov

from app.services.model_builder import ensure_city_sim_model

ACTION_LABELS = (
    "optimize_traffic",
    "build_drainage",
    "conserve_water",
    "clear_waste",
)


class OpenVINOService:
    """Manages local OpenVINO model loading and CPU-optimized offline inference."""

    def __init__(self, model_dir: Path, device: str = "CPU") -> None:
        if device != "CPU":
            raise ValueError("Project XENON enforces device='CPU' for ThinkPad E480 compatibility.")

        self.device = device
        self.core = ov.Core()
        self.model_path = ensure_city_sim_model(model_dir)

        # Aggressive CPU optimization for older Intel laptops (e.g., ThinkPad E480):
        # - LATENCY hint prioritizes fast single-tick response
        # - NUM_STREAMS=1 prevents thread oversubscription
        # - INFERENCE_NUM_THREADS=2 leaves CPU headroom for FastAPI, OS, and browser
        # - ENABLE_CPU_PINNING=NO avoids starving the async event loop
        cpu_config = {
            "PERFORMANCE_HINT": "LATENCY",
            "NUM_STREAMS": "1",
            "INFERENCE_NUM_THREADS": "2",
            "ENABLE_CPU_PINNING": "NO",
        }

        model = self.core.read_model(str(self.model_path))
        self.compiled_model = self.core.compile_model(
            model=model,
            device_name="CPU",
            config=cpu_config,
        )

        # Pre-allocate InferRequest and input buffer to avoid per-tick allocations
        self.infer_request = self.compiled_model.create_infer_request()
        self.input_port = self.compiled_model.input(0)
        self.output_port = self.compiled_model.output(0)
        self._input_buffer = np.zeros((1, 5), dtype=np.float32)

        # Warm up once on startup so first live tick has no JIT/cache spike
        self.predict_city_action(0.2, 0.2, 0.2, 0.2, 0.1)

    def get_available_devices(self) -> list[str]:
        """Return the list of local Intel OpenVINO inference devices."""
        return list(self.core.available_devices)

    def predict_city_action(
        self,
        traffic: float,
        flood_risk: float,
        water_scarcity: float,
        waste_backlog: float,
        rainfall: float,
    ) -> dict[str, object]:
        """Run synchronous offline inference on CPU using pre-allocated buffers."""
        self._input_buffer[0, 0] = traffic
        self._input_buffer[0, 1] = flood_risk
        self._input_buffer[0, 2] = water_scarcity
        self._input_buffer[0, 3] = waste_backlog
        self._input_buffer[0, 4] = rainfall

        start = time.perf_counter()
        self.infer_request.set_tensor(self.input_port, ov.Tensor(self._input_buffer))
        self.infer_request.infer()
        scores = self.infer_request.get_tensor(self.output_port).data[0]
        elapsed_ms = (time.perf_counter() - start) * 1000.0

        best_idx = int(np.argmax(scores))
        return {
            "device": self.device,
            "recommended_action": ACTION_LABELS[best_idx],
            "confidence": round(float(scores[best_idx]), 4),
            "urgency_scores": {
                label: round(float(scores[idx]), 4)
                for idx, label in enumerate(ACTION_LABELS)
            },
            "inference_ms": round(elapsed_ms, 3),
        }
