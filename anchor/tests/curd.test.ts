/* eslint-disable @typescript-eslint/no-require-imports */
import * as anchor from '@coral-xyz/anchor';
import { Program, web3 } from '@coral-xyz/anchor';
import { PublicKey, Keypair } from '@solana/web3.js';
import { beforeAll, describe, expect, it } from 'vitest';

import { Crud } from '../target/types/crud';
const IDL = require("../target/idl/crud.json");

const crudAddress = new PublicKey("2DbhpqZr1Poevq8ENHqvvdmYEc5aVsy23w3fapxQhoca");

describe("Crud", () => {
    let context;

    anchor.setProvider(anchor.AnchorProvider.env());
    // console.log("env", anchor.AnchorProvider.env());
    const crudProgram = anchor.workspace.Crud as Program<Crud>;

    let pollPublicKey: PublicKey;

    //该地址为钱包组件的地址用于验证生成的pda和界面操作时生成的是否一致
    const testWalletAddress = "3rtbX6mQMgJowdT8LgM9M155YVybQj5K7ayuVX5VmdA2";

    const provider = anchor.getProvider();

    it('Create Journal', async () => {
        console.log("title: ", Buffer.from("3456", 'utf-8'));
        console.log("address: ", new PublicKey(testWalletAddress).toBuffer());
        const [journalPda] = PublicKey.findProgramAddressSync(
            //[Buffer.from("3456", 'utf-8'), new PublicKey(testWalletAddress).toBuffer()],
            [Buffer.from("3456", 'utf-8'), provider.publicKey!.toBuffer()],
            crudAddress
        );
        console.log("pda Address:", journalPda.toBase58());

        // 数据会上链
        // await crudProgram.methods.createJournalEntry(
        //     "34567", "55555"
        // ).accounts({
        //     owner: provider.publicKey,
        // }).rpc();

        //数据不上链，只模拟结果
        await crudProgram.methods.createJournalEntry(
            "345677", "55555"
        ).accounts({
            owner: provider.publicKey,
        }).simulate();

        const poll = await crudProgram.account.journalEntryState.fetch(journalPda);
        console.log("Poll Address:", journalPda.toBase58());
        console.log("Poll Data:", poll);
    });

    it("show journal list", async () => {
        const journals = await crudProgram.account.journalEntryState.all();
        console.log("total journals:", journals.length);
    });
});

