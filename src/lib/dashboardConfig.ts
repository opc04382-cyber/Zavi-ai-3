import { useEffect, useState } from "react";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebase";
import { DEFAULT_DASHBOARD_SKIN, isDashboardSkinId, type DashboardSkinId } from "../components/dashboard-skins";

const dashboardRef = () => doc(db, "dashboardConfig", "active");
type DashboardState = { active: DashboardSkinId; status: "loading" | "ready" | "cached" | "unavailable" };

export function useDashboardConfig(enabled = true): DashboardState {
  const [state, setState] = useState<DashboardState>({ active: DEFAULT_DASHBOARD_SKIN, status: "loading" });
  useEffect(() => {
    if (!enabled) return;
    try {
      return onSnapshot(dashboardRef(), { includeMetadataChanges: true }, snapshot => {
      if (snapshot.metadata.hasPendingWrites) return;
      const id = snapshot.exists() ? snapshot.data().skinId : DEFAULT_DASHBOARD_SKIN;
      if (!isDashboardSkinId(id)) {
        setState(old => ({ ...old, status: "unavailable" }));
        return;
      }
      setState({ active: id, status: snapshot.metadata.fromCache ? "cached" : "ready" });
    }, () => setState(old => ({ ...old, status: "unavailable" })));
    } catch {
      setState(old => ({ ...old, status: "unavailable" }));
    }
  }, [enabled]);
  return state;
}

// The backend rules independently verify administrator status and the exact allowed fields.
export async function publishDashboardSkin(skinId: DashboardSkinId, uid: string): Promise<void> {
  if (!uid || !isDashboardSkinId(skinId)) throw new Error("Invalid dashboard selection.");
  await setDoc(dashboardRef(), { skinId, updatedBy: uid, updatedAt: serverTimestamp() });
}
