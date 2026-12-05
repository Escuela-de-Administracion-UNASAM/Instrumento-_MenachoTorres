import { createContext } from "react";

export type StepStatus = { id: string; done: string };
/** El proyecto abierto informa al menú lateral qué pasos obligatorios están completos. */
export const ReportSteps = createContext<(status: StepStatus) => void>(() => {});
