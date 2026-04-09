import React, { useState, useEffect, useImperativeHandle, forwardRef } from "react";
import { RefreshCw } from "lucide-react";

interface CaptchaProps {
  onValidate: (isValid: boolean) => void;
}

export interface CaptchaHandle {
  reset: () => void;
}

const Captcha = forwardRef<CaptchaHandle, CaptchaProps>(({ onValidate }, ref) => {
  const [num1, setNum1] = useState(0);
  const [num2, setNum2] = useState(0);
  const [operator, setOperator] = useState<"+" | "-">("+");
  const [userAnswer, setUserAnswer] = useState("");
  const [correctAnswer, setCorrectAnswer] = useState(0);

  const generateChallenge = () => {
    const n1 = Math.floor(Math.random() * 10) + 1;
    const n2 = Math.floor(Math.random() * 10) + 1;
    const op = Math.random() > 0.5 ? "+" : "-";
    
    setNum1(n1);
    setNum2(n2);
    setOperator(op as "+" | "-");
    setCorrectAnswer(op === "+" ? n1 + n2 : n1 - n2);
    setUserAnswer("");
    onValidate(false);
  };

  useEffect(() => {
    generateChallenge();
  }, []);

  useEffect(() => {
    if (parseInt(userAnswer) === correctAnswer) {
      onValidate(true);
    } else {
      onValidate(false);
    }
  }, [userAnswer, correctAnswer]);

  useImperativeHandle(ref, () => ({
    reset: generateChallenge
  }));

  return (
    <div className="space-y-2 rounded-xl border-2 border-purple-900/30 bg-purple-900/10 p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-black uppercase tracking-widest text-purple-400">Security Check</span>
        <button 
          type="button"
          onClick={generateChallenge}
          className="text-purple-500 hover:text-purple-400 transition-colors"
        >
          <RefreshCw size={14} />
        </button>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex h-10 w-24 items-center justify-center rounded-lg bg-[#0a0a0a] text-lg font-black text-white shadow-inner">
          {num1} {operator} {num2} = ?
        </div>
        <input 
          type="number"
          value={userAnswer}
          onChange={(e) => setUserAnswer(e.target.value)}
          placeholder="Answer"
          className="h-10 w-full rounded-lg border-2 border-purple-900/50 bg-[#111] px-3 text-white outline-none focus:border-purple-500 transition-all"
        />
      </div>
      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-tighter">Please solve this to prove you are human</p>
    </div>
  );
});

Captcha.displayName = "Captcha";
export default Captcha;
