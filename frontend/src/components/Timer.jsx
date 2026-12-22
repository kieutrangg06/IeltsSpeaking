// Component đồng hồ tròn SVG đếm ngược thời gian chuẩn bị / nói (nhấp nháy cảnh báo khi còn <= 10 giây)
"use client";
import React, { useEffect, useState } from "react";
import { Clock, AlertTriangle } from "lucide-react";
// Định dạng giây thành mm:ss
const formatTime = (s) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;
export const Timer = ({ totalSeconds, isRunning, onFinish, label = "Thời gian làm bài", }) => {
    const [timeLeft, setTimeLeft] = useState(totalSeconds);
    // Đặt lại thời gian mỗi khi đổi câu hỏi hoặc đổi giai đoạn Part 2
    useEffect(() => {
        setTimeLeft(totalSeconds);
    }, [totalSeconds]);
    // Đếm ngược mỗi 1 giây khi isRunning === true; hết giờ thì gọi hàm onFinish()
    useEffect(() => {
        if (!isRunning)
            return;
        if (timeLeft <= 0) {
            if (onFinish)
                onFinish();
            return;
        }
        const interval = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev <= 1) {
                    clearInterval(interval);
                    if (onFinish)
                        onFinish();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(interval);
    }, [isRunning, timeLeft, onFinish]);
    const percentage = Math.max(0, Math.min(100, (timeLeft / totalSeconds) * 100));
    const isWarning = timeLeft <= 10 && timeLeft > 0;
    const isDone = timeLeft === 0;
    return (<div className="flex flex-col items-center justify-center p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
      <div className="flex items-center gap-2 mb-2 text-xs font-bold uppercase tracking-wider text-gray-600">
        <Clock className={`w-4 h-4 ${isWarning ? "text-amber-500 animate-pulse" : "text-red-600"}`}/>
        <span>{label}</span>
      </div>

      <div className="relative flex items-center justify-center my-2">
        {/* SVG Circular Ring */}
        <svg className="w-28 h-28 transform -rotate-90">
          <circle cx="56" cy="56" r="48" className="stroke-gray-100" strokeWidth="8" fill="transparent"/>
          <circle cx="56" cy="56" r="48" className={`transition-all duration-1000 stroke-current ${isWarning ? "text-amber-500" : isDone ? "text-red-500" : "text-red-600"}`} strokeWidth="8" strokeDasharray={2 * Math.PI * 48} strokeDashoffset={2 * Math.PI * 48 * (1 - percentage / 100)} strokeLinecap="round" fill="transparent"/>
        </svg>

        <div className="absolute flex flex-col items-center">
          <span className={`text-2xl font-black font-mono tracking-tight ${isWarning ? "text-amber-600 animate-pulse" : isDone ? "text-red-600" : "text-gray-900"}`}>
            {formatTime(timeLeft)}
          </span>
          <span className="text-[10px] text-gray-500 font-semibold uppercase mt-0.5">
            {isDone ? "Hết giờ" : isRunning ? "Đang đếm ngược" : "Tạm dừng"}
          </span>
        </div>
      </div>

      {isWarning && (<div className="mt-1 flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 px-2.5 py-1 rounded border border-amber-200 font-medium">
          <AlertTriangle className="w-3.5 h-3.5"/>
          <span>Sắp hết thời gian! Hãy hoàn thành ý nói.</span>
        </div>)}
    </div>);
};
