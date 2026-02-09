/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { useWalletConnection, useSendTransaction, useSolanaClient } from "@solana/react-hooks";
import { Base58EncodedBytes, type Address, AccountRole, AccountMeta } from "@solana/kit";
import { Button } from "@/components/ui/button";
import { Trash2Icon, SquarePenIcon } from "lucide-react";
import { CRUD_PROGRAM_ADDRESS } from "../generated/crud";
import { getJournalEntryStateDecoder, getUpdateJournalEntryInstructionDataEncoder ,getDeleteJournalEntryInstructionDataEncoder } from "../anchor/generated";

const SYSTEM_PROGRAM_ADDRESS = "11111111111111111111111111111111" as Address;


interface Journal {
    title: string;
    message: string;
    pda: string;
    isOwner: boolean;
}

export function JournalList() {
    const [journals, setJournals] = useState<Journal[]>([]);
    const [updateIndex, setUpdateIndex] = useState<number|null>(null);
    const [message, setMessage] = useState<string>("");
    const { wallet, status } = useWalletConnection();
    const { send, isSending } = useSendTransaction();
    const client = useSolanaClient();

    useEffect(() => {
        if (!wallet || status !== "connected") return;
        /*
         * 只读取自己的日志，读全部日志则移除filters
         * 读取全部日志需注意编解码问题，写入时配合处理
        */
        const fetchAccounts = async () => {
            const accounts = await client.runtime.rpc.getProgramAccounts(CRUD_PROGRAM_ADDRESS, {
                encoding: "base64",
                filters: [
                    {
                        memcmp: {
                            offset: 8n,
                            bytes: wallet.account.address as unknown as Base58EncodedBytes,
                            encoding: "base58",
                        }
                    }
                ]
            }).send();

            console.log("journals: ", accounts);

            if(accounts) {
                const decoded = accounts.map((item)  => {
                    const base64Data = item.account.data[0];
                    const bytes = Buffer.from(base64Data, item.account.data[1]);
                    const data = getJournalEntryStateDecoder().decode(bytes);
                    
                    return {
                        title: data.title,
                        message: data.message,
                        pda: item.pubkey,
                        isOwner: data.owner.toLocaleLowerCase() == wallet.account.address.toLocaleLowerCase()
                    };
                });
                setJournals(decoded);
            }
        }
        fetchAccounts();
    }, [wallet, status, client]);

    useEffect(() => {
        if (updateIndex !== null && journals[updateIndex]) {
            setMessage(journals[updateIndex].message);
        }
    }, [journals, updateIndex]);

    const choiceJournal = (index: number) => {
        setUpdateIndex(index);
    }

    const updateJournal = async () => {
        if(message === journals[updateIndex!].message) {
            setUpdateIndex(null);
            return;
        }

        try {
            const instruction = {
                programAddress: CRUD_PROGRAM_ADDRESS,
                accounts: [
                    { address: journals[updateIndex!].pda as Address, role: AccountRole.WRITABLE },                        // PDA 账户
                    { address: wallet!.account.address, role: AccountRole.WRITABLE_SIGNER},                                // owner
                    { address: SYSTEM_PROGRAM_ADDRESS, role: AccountRole.READONLY }
                ] satisfies readonly AccountMeta[],
                data: getUpdateJournalEntryInstructionDataEncoder().encode({
                    title: journals[updateIndex!].title,
                    message
                })
            };

            const signature = await send({
                instructions: [instruction],
            });
            journals[updateIndex!].message = message;
            setUpdateIndex(null);
            console.log("update journal: tx: ", signature.toString());
        }
        catch(err: any) {
            console.error("修改失败:", (err.msg || err.toString()));
        }
    }

    const deleteJournal = async (index: number) => {
        if(index === null || index === undefined) return;
        try {
            const instruction = {
                programAddress: CRUD_PROGRAM_ADDRESS,
                accounts: [
                    { address: journals[index].pda as Address, role: AccountRole.WRITABLE },                        // PDA 账户
                    { address: wallet!.account.address, role: AccountRole.WRITABLE_SIGNER},                          // owner
                    { address: SYSTEM_PROGRAM_ADDRESS, role: AccountRole.READONLY }
                ] satisfies readonly AccountMeta[],
                data: getDeleteJournalEntryInstructionDataEncoder().encode({
                    title: journals[index].title
                })
            };
            const signature = await send({
                instructions: [instruction],
            });
            journals.splice(index, 1);
            console.log("delete journal: tx: ", signature.toString());

        }
        catch(err: any) {
            console.error("删除失败:", (err.msg || err.toString()));
        }
    }

    return (
        <section className="w-full max-w-3xl space-y-4 rounded-2xl border border-border-low bg-card p-6 shadow-[0_20px_80px_-50px_rgba(0,0,0,0.35)]">
            <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                    <p className="text-lg font-semibold">我的日志</p>
                </div>
            </div>
           {
                journals.map((item, idx) => (
                    <div key={idx} className="flex-col rounded-xl border border-border-low bg-cream/30 p-4">
                        <div className="flex justify-between">
                            {/* 
                            不能修改标题，否则找不到pda
                            {
                                updateIndex !== idx 
                                ? <div className="text-sm font-bold">{item.title}</div>
                                : <input type="text" maxLength={50} value={title} onChange={(e) => setTitle(e.target.value)}
                                    className="flex-1 rounded-lg w-full border border-border-low px-4 py-2.5 mt-2 text-sm outline-none transition placeholder:text-muted focus:border-foreground/30 disabled:cursor-not-allowed disabled:opacity-60"
                                    />
                            } 
                            */}
                            <div className="text-sm font-bold">{item.title}</div>
                            
                            { item.isOwner && (
                                <div className="flex gap-2 items-center ml-4">
                                    <Trash2Icon size={16} className="cursor-pointer" onClick={() => deleteJournal(idx)} />
                                    <SquarePenIcon size={16} className="cursor-pointer" onClick={() => choiceJournal(idx)} />
                                </div>
                            )}
                        </div>
                        {
                            updateIndex !== idx 
                            ? <div className="text-sm">{item.message}</div>
                            : <>
                                <textarea rows={3} maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)}
                                    className="flex-1 rounded-lg w-full border border-border-low px-4 py-2.5 mt-2 text-sm outline-none transition placeholder:text-muted focus:border-foreground/30 disabled:cursor-not-allowed disabled:opacity-60"
                                    />
                                <Button variant="outline" className="cursor-pointer" disabled={isSending} onClick={() => updateJournal()}>确认</Button>
                            </>
                        }
                    </div>
                ))
            }
        </section>
    );
}