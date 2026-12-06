// Public surface of the masterdata feature: routes and other features import from "@/features/masterdata" only.
export { default as AdminMasterData } from "./components/AdminMasterData";
export { default as MasterPicker, masterLabel } from "./components/MasterPicker";
export * from "./api/masterdataApi";
export * from "./types/masterdata.types";
