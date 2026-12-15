import { useContext } from "react";
import { LayoutContext } from "../context/layout-context";

export function useLayout() {
    return useContext(LayoutContext);
}
