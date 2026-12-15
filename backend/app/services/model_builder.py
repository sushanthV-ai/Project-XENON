"""Compact offline OpenVINO IR model builder for Project XENON.

Constructs a lightweight 2-layer MLP (5 -> 16 -> 4) directly using OpenVINO
opset13 so the backend runs 100% offline with zero external model downloads
or heavy training framework dependencies.
"""

from pathlib import Path
import numpy as np
import openvino as ov
from openvino import opset13 as ops


def ensure_city_sim_model(model_dir: Path) -> Path:
    """Create and serialize a compact OpenVINO IR model if not already present."""
    model_dir.mkdir(parents=True, exist_ok=True)
    xml_path = model_dir / "city_sim_model.xml"
    bin_path = model_dir / "city_sim_model.bin"

    if xml_path.exists() and bin_path.exists():
        return xml_path

    # Inputs: [traffic, flood_risk, water_scarcity, waste_backlog, rainfall] in [0, 1]
    input_node = ops.parameter([1, 5], ov.Type.f32, name="city_state")

    # Layer 1: 5 -> 16 (pre-calibrated weights for urban risk & action scoring)
    w1_data = np.array(
        [
            [0.85, 0.15, 0.10, 0.20, 0.05, -0.30, 0.40, 0.10, 0.25, -0.15, 0.35, 0.20, 0.10, 0.50, -0.20, 0.30],
            [0.10, 0.90, 0.20, 0.15, 0.70, 0.25, -0.10, 0.35, 0.15, 0.60, -0.20, 0.45, 0.30, 0.10, 0.55, 0.20],
            [0.15, 0.20, 0.85, 0.10, 0.15, 0.65, 0.30, -0.15, 0.40, 0.20, 0.50, -0.10, 0.45, 0.25, 0.15, 0.35],
            [0.20, 0.15, 0.10, 0.85, 0.20, 0.10, 0.70, 0.25, -0.20, 0.35, 0.15, 0.60, 0.20, 0.30, 0.40, -0.15],
            [0.05, 0.75, -0.25, 0.30, 0.80, -0.15, 0.20, 0.65, 0.10, 0.50, -0.30, 0.35, 0.40, 0.15, 0.60, 0.10],
        ],
        dtype=np.float32,
    )
    b1_data = np.full((1, 16), -0.15, dtype=np.float32)

    w1 = ops.constant(w1_data, ov.Type.f32, name="w1")
    b1 = ops.constant(b1_data, ov.Type.f32, name="b1")
    fc1 = ops.add(ops.matmul(input_node, w1, transpose_a=False, transpose_b=False), b1)
    act1 = ops.relu(fc1)

    # Layer 2: 16 -> 4 outputs:
    # [traffic_action_score, flood_action_score, water_action_score, waste_action_score]
    w2_data = np.array(
        [
            [0.90, 0.05, 0.05, 0.10],
            [0.05, 0.90, 0.10, 0.10],
            [0.05, 0.10, 0.90, 0.05],
            [0.10, 0.10, 0.05, 0.90],
            [0.05, 0.75, -0.10, 0.20],
            [-0.10, 0.10, 0.75, 0.05],
            [0.25, 0.05, 0.15, 0.75],
            [0.10, 0.60, 0.05, 0.20],
            [0.35, 0.15, 0.45, -0.10],
            [-0.05, 0.55, 0.20, 0.30],
            [0.40, -0.15, 0.50, 0.15],
            [0.15, 0.40, -0.05, 0.55],
            [0.10, 0.30, 0.45, 0.20],
            [0.55, 0.10, 0.20, 0.25],
            [-0.10, 0.50, 0.15, 0.35],
            [0.30, 0.20, 0.35, -0.05],
        ],
        dtype=np.float32,
    )
    b2_data = np.zeros((1, 4), dtype=np.float32)

    w2 = ops.constant(w2_data, ov.Type.f32, name="w2")
    b2 = ops.constant(b2_data, ov.Type.f32, name="b2")
    logits = ops.add(ops.matmul(act1, w2, transpose_a=False, transpose_b=False), b2)
    probs = ops.sigmoid(logits, name="action_scores")

    model = ov.Model([probs], [input_node], "XenonCitySimMLP")
    ov.serialize(model, str(xml_path), str(bin_path))
    return xml_path
