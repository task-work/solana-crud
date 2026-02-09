/* eslint-disable @typescript-eslint/ban-ts-comment */
/* eslint-disable @typescript-eslint/no-require-imports */
/* eslint-disable @typescript-eslint/no-explicit-any */

"use client";
import { useState } from "react";
import { useWalletConnection, useSendTransaction } from "@solana/react-hooks";
import { getProgramDerivedAddress, getAddressEncoder, type Address } from "@solana/kit";
import { getCreateJournalEntryInstructionDataEncoder, getDeleteJournalEntryInstructionDataEncoder } from "../anchor/generated";
import { CRUD_PROGRAM_ADDRESS } from "../generated/crud";
import { Button } from "@/components/ui/button";

const SYSTEM_PROGRAM_ADDRESS = "11111111111111111111111111111111" as Address;

export function JournalForm() {
  const { wallet, status } = useWalletConnection();
  const { send, isSending } = useSendTransaction();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");

  const saveHandle = async () => {
    if (!wallet) return;
    
    try {
      const [pda] = await getProgramDerivedAddress({
        programAddress: CRUD_PROGRAM_ADDRESS,
        seeds: [
          new TextEncoder().encode(title),
          getAddressEncoder().encode(wallet.account.address),
        ]
      });

      /**
       * role: 3    writable + signer（可写 + 必须签名）
       * role: 2    signer（只签名，不可写）
       * role: 1    writable（可写，非 signer）
       * role: 0    readonly（只读，非 signer）
       */
      const instruction = {
        programAddress: CRUD_PROGRAM_ADDRESS,
        accounts: [
          { address: wallet.account.address, role: 3 },        // owner
          { address: pda, role: 1 },                           // PDA 账户
          { address: SYSTEM_PROGRAM_ADDRESS, role: 0 }
        ],
        data: getCreateJournalEntryInstructionDataEncoder().encode({
          title,
          message
        })
      };
      const signature = await send({
        instructions: [instruction],
      });
      console.log("create journal: tx: ", signature.toString());
    }
    catch(err: any) {
      console.error("交易失败:", (err.msg || err.toString()));
    }
  };

  if (status !== "connected") {
    return (
      <section className="w-full max-w-3xl space-y-4 rounded-2xl border border-border-low bg-card p-6 shadow-[0_20px_80px_-50px_rgba(0,0,0,0.35)]">
        <div className="space-y-1">
          <p className="text-lg font-semibold">SOL Vault</p>
          <p className="text-sm text-muted">Connect your wallet to interact.</p>
        </div>
        <div className="rounded-lg bg-cream/50 p-4 text-center text-sm text-muted">
          Wallet not connected
        </div>
      </section>
    );
  }

  return (
    <section className="w-full max-w-3xl space-y-4 rounded-2xl border border-border-low bg-card p-6 shadow-[0_20px_80px_-50px_rgba(0,0,0,0.35)]">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-lg font-semibold">发布日志</p>
          <p className="text-sm text-muted">编写您的日志内容</p>
        </div>
      </div>

      <div className="rounded-xl border border-border-low bg-cream/30 p-4">
        <p className="font-bold uppercase tracking-wide text-muted">填写日志</p>
        <input
          type="text"
          placeholder="请输入日志标题"
          maxLength={50}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="flex-1 rounded-lg w-full border border-border-low px-4 py-2.5 mt-2 text-sm outline-none transition placeholder:text-muted focus:border-foreground/30 disabled:cursor-not-allowed disabled:opacity-60"
        />

        <textarea
          rows={3}
          placeholder="请输入日志内容"
          maxLength={500}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="flex-1 rounded-lg w-full border border-border-low px-4 py-2.5 mt-2 text-sm outline-none transition placeholder:text-muted focus:border-foreground/30 disabled:cursor-not-allowed disabled:opacity-60"
        />

        <Button variant="outline" disabled={isSending} onClick={saveHandle}
          className="w-full rounded-lg border border-border-low bg-card px-4 py-2.5 text-sm font-medium transition hover:-translate-y-0.5 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer">
          发表
        </Button>
      </div>
    </section>
  );
}

