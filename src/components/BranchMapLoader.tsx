"use client";
import dynamic from "next/dynamic";
import type { MapPoint } from "@/lib/locations";

const BranchMap = dynamic(() => import("./BranchMap"), { ssr: false, loading: () => <div className="skeleton h-[70vh]" /> });
export function BranchMapLoader(props: { points: MapPoint[]; center: [number, number]; zoom: number }) { return <BranchMap {...props} />; }
