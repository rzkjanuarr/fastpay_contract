use anchor_lang::prelude::*;

declare_id!("D2MrauesmqwRTT59otk75TUn3ZuZFGBb2EhhWM1qd5Hx");

#[program]
pub mod fastpay {
    use super::*;

    pub fn record_tip(
        ctx: Context<RecordTip>,
        amount: u64,
        message: String,
        timestamp: i64,
    ) -> Result<()> {
        // Validate message length
        require!(
            message.len() <= 200,
            FastPayError::MessageTooLong
        );

        // Validate amount > 0
        require!(amount > 0, FastPayError::InvalidAmount);

        let tip = &mut ctx.accounts.tip_record;

        tip.sender = ctx.accounts.sender.key();
        tip.receiver = ctx.accounts.receiver.key();
        tip.amount = amount;
        tip.message = message;
        tip.timestamp = timestamp;
        tip.bump = ctx.bumps.tip_record;

        emit!(TipRecorded {
            sender: tip.sender,
            receiver: tip.receiver,
            amount: tip.amount,
            timestamp: tip.timestamp,
        });

        msg!(
            "Tip recorded: {} lamports from {} to {}",
            amount,
            ctx.accounts.sender.key(),
            ctx.accounts.receiver.key()
        );

        Ok(())
    }
}

// ─── Accounts ───────────────────────────────────────────────

#[derive(Accounts)]
#[instruction(amount: u64, message: String, timestamp: i64)]
pub struct RecordTip<'info> {
    #[account(
        init,
        payer = sender,
        space = TipRecord::space(&message),
        seeds = [
            b"tip",
            sender.key().as_ref(),
            receiver.key().as_ref(),
            &timestamp.to_le_bytes(),
        ],
        bump
    )]
    pub tip_record: Account<'info, TipRecord>,

    #[account(mut)]
    pub sender: Signer<'info>,

    /// CHECK: Receiver is only used as a public key
    pub receiver: UncheckedAccount<'info>,

    pub system_program: Program<'info, System>,
}

// ─── State ──────────────────────────────────────────────────

#[account]
pub struct TipRecord {
    pub sender: Pubkey,   // 32 bytes
    pub receiver: Pubkey, // 32 bytes
    pub amount: u64,      // 8 bytes
    pub message: String,  // 4 + dynamic bytes
    pub timestamp: i64,   // 8 bytes
    pub bump: u8,         // 1 byte
}

impl TipRecord {
    pub fn space(message: &str) -> usize {
        8 // discriminator
        + 32 // sender
        + 32 // receiver
        + 8 // amount
        + 4 + message.len() // string prefix + content
        + 8 // timestamp
        + 1 // bump
    }
}

// ─── Events ─────────────────────────────────────────────────

#[event]
pub struct TipRecorded {
    pub sender: Pubkey,
    pub receiver: Pubkey,
    pub amount: u64,
    pub timestamp: i64,
}

// ─── Errors ─────────────────────────────────────────────────

#[error_code]
pub enum FastPayError {
    #[msg("Message exceeds 200 characters")]
    MessageTooLong,

    #[msg("Amount must be greater than 0")]
    InvalidAmount,
}
