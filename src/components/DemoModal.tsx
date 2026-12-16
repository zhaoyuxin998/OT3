import { useState, type FormEvent } from 'react';
import { CheckCircle2, X } from 'lucide-react';

interface DemoModalProps {
  open: boolean;
  onClose: () => void;
}

export default function DemoModal({ open, onClose }: DemoModalProps) {
  const [name, setName] = useState('');
  const [org, setOrg] = useState('');
  const [email, setEmail] = useState('');
  const [scene, setScene] = useState('药物研发管线与靶点情报');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !org.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('请填写姓名、所属机构与有效的企业邮箱地址。');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  const resetAndClose = () => {
    setSubmitted(false);
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040B14]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-modal-title"
    >
      <div className="relative w-full max-w-md rounded-xl border border-[#33D2CF]/30 bg-[#0E2038] p-6 shadow-2xl">
        <button
          type="button"
          onClick={resetAndClose}
          aria-label="关闭窗口"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {submitted ? (
          <div className="py-4 text-center">
            <CheckCircle2 className="mx-auto h-11 w-11 text-[#33D2CF]" />
            <h3 id="demo-modal-title" className="mt-4 text-lg font-semibold text-white">
              演示预约已收到
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              感谢 {name}（{org}）。AIMed 解决方案架构师将在 1 个工作日内通过{' '}
              <span className="font-mono-num text-[#33D2CF]">{email}</span> 与您对接「{scene}」专属演示环境。
            </p>
            <button
              type="button"
              onClick={resetAndClose}
              className="mt-6 w-full rounded-lg bg-gradient-to-r from-[#0B9E9B] to-[#5B57D9] py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95"
            >
              返回浏览
            </button>
          </div>
        ) : (
          <>
            <div className="text-xs font-medium tracking-wide text-[#33D2CF]">企业级医药本体与智能体</div>
            <h3 id="demo-modal-title" className="mt-1 text-xl font-bold text-white">
              预约 AIMed 产品演示
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              获取 101 类医药本体图谱、私有化部署方案与垂直领域智能体沙箱试用权限。
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300">您的姓名</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例如：张敏"
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#081322] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-[#33D2CF] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">企业 / 机构名称</label>
                <input
                  type="text"
                  value={org}
                  onChange={(e) => setOrg(e.target.value)}
                  placeholder="例如：某生物医药研发中心"
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#081322] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-[#33D2CF] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">企业邮箱</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#081322] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-[#33D2CF] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">重点关注场景</label>
                <select
                  value={scene}
                  onChange={(e) => setScene(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#081322] px-3 py-2 text-sm text-white focus:border-[#33D2CF] focus:outline-none"
                >
                  <option>药物研发管线与靶点情报</option>
                  <option>临床试验设计与中心筛选</option>
                  <option>医药专利 FTO 与法律状态监控</option>
                  <option>医疗器械注册与不良事件警戒</option>
                  <option>药品上市准入与医学网络分析</option>
                </select>
              </div>

              {error && <div className="text-xs text-rose-400">{error}</div>}

              <button
                type="submit"
                className="mt-2 w-full cursor-pointer rounded-lg bg-gradient-to-r from-[#0B9E9B] to-[#5B57D9] py-2.5 text-sm font-semibold text-white transition-transform hover:brightness-110 active:scale-[0.99]"
              >
                提交预约申请
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
