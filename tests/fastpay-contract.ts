import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { FastpayContract } from "../target/types/fastpay_contract";
import { PublicKey, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { assert } from "chai";

describe("fastpay", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.FastpayContract as Program<FastpayContract>;
  const sender = provider.wallet as anchor.Wallet;
  const receiver = anchor.web3.Keypair.generate();

  // ── SC-4a: Unit Tests ──────────────────────────────────────

  it("SC-4a: Records a tip successfully", async () => {
    const amount = new anchor.BN(0.01 * LAMPORTS_PER_SOL); // 0.01 SOL
    const message = "Great work! Here's a tip 🚀";
    const timestamp = Math.floor(Date.now() / 1000);

    // Derive PDA
    const [tipRecordPda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("tip"),
        sender.publicKey.toBuffer(),
        receiver.publicKey.toBuffer(),
        Buffer.from(new anchor.BN(timestamp).toArray("le", 8)),
      ],
      program.programId
    );

    await program.methods
      .recordTip(amount, message, new anchor.BN(timestamp))
      .accounts({
        tipRecord: tipRecordPda,
        sender: sender.publicKey,
        receiver: receiver.publicKey,
      })
      .rpc();

    // Fetch and assert
    const tipRecord = await program.account.tipRecord.fetch(tipRecordPda);

    assert.equal(tipRecord.sender.toBase58(), sender.publicKey.toBase58());
    assert.equal(tipRecord.receiver.toBase58(), receiver.publicKey.toBase58());
    assert.equal(tipRecord.amount.toNumber(), amount.toNumber());
    assert.equal(tipRecord.message, message);
    assert.isAbove(tipRecord.timestamp.toNumber(), 0);

    console.log("✅ TipRecord created at:", tipRecordPda.toBase58());
    console.log("   Amount:", tipRecord.amount.toNumber(), "lamports");
    console.log("   Message:", tipRecord.message);
  });

  it("SC-4a: Fails when message exceeds 200 chars", async () => {
    const amount = new anchor.BN(1000);
    const longMessage = "a".repeat(201);
    const timestamp = Math.floor(Date.now() / 1000) + 1;

    const [tipRecordPda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("tip"),
        sender.publicKey.toBuffer(),
        receiver.publicKey.toBuffer(),
        Buffer.from(new anchor.BN(timestamp).toArray("le", 8)),
      ],
      program.programId
    );

    try {
      await program.methods
        .recordTip(amount, longMessage, new anchor.BN(timestamp))
        .accounts({
          tipRecord: tipRecordPda,
          sender: sender.publicKey,
          receiver: receiver.publicKey,
        })
        .rpc();
      assert.fail("Should have thrown MessageTooLong error");
    } catch (err: any) {
      assert.include(err.message, "MessageTooLong");
      console.log("✅ Correctly rejected long message");
    }
  });

  it("SC-4a: Fails when amount is zero", async () => {
    const amount = new anchor.BN(0);
    const timestamp = Math.floor(Date.now() / 1000) + 2;

    const [tipRecordPda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("tip"),
        sender.publicKey.toBuffer(),
        receiver.publicKey.toBuffer(),
        Buffer.from(new anchor.BN(timestamp).toArray("le", 8)),
      ],
      program.programId
    );

    try {
      await program.methods
        .recordTip(amount, "test", new anchor.BN(timestamp))
        .accounts({
          tipRecord: tipRecordPda,
          sender: sender.publicKey,
          receiver: receiver.publicKey,
        })
        .rpc();
      assert.fail("Should have thrown InvalidAmount error");
    } catch (err: any) {
      assert.include(err.message, "InvalidAmount");
      console.log("✅ Correctly rejected zero amount");
    }
  });

  // ── SC-4b: E2E Test ────────────────────────────────────────

  it("SC-4b: E2E — Full tip flow on Devnet", async () => {
    const tipAmountSOL = 0.005;
    const amount = new anchor.BN(tipAmountSOL * LAMPORTS_PER_SOL);
    const message = "FastPay E2E test tip!";
    const timestamp = Math.floor(Date.now() / 1000) + 3;

    const [tipRecordPda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("tip"),
        sender.publicKey.toBuffer(),
        receiver.publicKey.toBuffer(),
        Buffer.from(new anchor.BN(timestamp).toArray("le", 8)),
      ],
      program.programId
    );

    const tx = await program.methods
      .recordTip(amount, message, new anchor.BN(timestamp))
      .accounts({
        tipRecord: tipRecordPda,
        sender: sender.publicKey,
        receiver: receiver.publicKey,
      })
      .rpc();

    console.log("✅ E2E tx:", tx);
    console.log(
      "   Explorer: https://explorer.solana.com/tx/" + tx + "?cluster=devnet"
    );

    const record = await program.account.tipRecord.fetch(tipRecordPda);
    assert.equal(record.amount.toNumber(), amount.toNumber());
    assert.equal(record.message, message);
  });
});
