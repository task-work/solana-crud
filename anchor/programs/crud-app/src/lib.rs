use anchor_lang::prelude::*;

declare_id!("2DbhpqZr1Poevq8ENHqvvdmYEc5aVsy23w3fapxQhoca");

#[program]
pub mod crud {
    use super::*;

    //创建日志
    pub fn create_journal_entry(ctx: Context<CreateEntry>, title: String, message: String) -> Result<()> {

        let journal_entry = &mut ctx.accounts.journal_entry;
        journal_entry.owner = *ctx.accounts.owner.key;
        journal_entry.title = title;
        journal_entry.message = message;
        msg!("create journal, address: {}", journal_entry.owner.to_string());
        msg!("create journal, pda: {}", journal_entry.key().to_string());
        msg!("create journal, title: {}, message: {}", journal_entry.title, journal_entry.message);
        Ok(())
    }

    //更新日志
    pub fn update_journal_entry(_ctx: Context<UpdateEntry>, _title: String, message: String) -> Result<()> {
        let journal_entry =  &mut _ctx.accounts.journal_entry;
        let owner = &_ctx.accounts.owner;
        require!(
            journal_entry.owner == owner.key(),
            ErrorCode::Unauthorized
        );

        journal_entry.message = message;

        msg!("update journal, address: {}", journal_entry.owner.to_string());
        msg!("update journal, pda: {}", journal_entry.key().to_string());
        msg!("update journal, title: {}, message: {}", journal_entry.title, journal_entry.message);

        Ok(())
    }

    //删除日志
    pub fn delete_journal_entry(_ctx: Context<DeleteEntry>, _title: String) -> Result<()> {

        let journal = &_ctx.accounts.journal_entry;
        let owner = &_ctx.accounts.owner;

        require!(
            journal.owner == owner.key(),
            ErrorCode::Unauthorized
        );

        msg!("delete journal, address: {}", journal.owner.key().to_string());
        msg!("delete journal, pda: {}", journal.key().to_string());
        msg!("delete journal, title: {}", journal.title);

        Ok(())
    }
}

#[derive(Accounts)]
#[instruction(title: String)]   
pub struct CreateEntry<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,

    #[account(
        init,
        seeds = [title.as_bytes(), owner.key().as_ref()],
        space = 8 + JournalEntryState::INIT_SPACE,
        payer = owner,
        bump,
    )]
    pub journal_entry: Account<'info, JournalEntryState>,

    pub  system_program: Program<'info, System>
}

#[derive(Accounts)]
#[instruction(title: String)]   
pub struct UpdateEntry<'info> {
    #[account(
        mut,
        seeds = [title.as_bytes(), owner.key().as_ref()],
        bump,
        realloc = 8 + JournalEntryState::INIT_SPACE,
        realloc:: payer = owner,
        realloc::zero = true
    )]
    pub journal_entry: Account<'info, JournalEntryState>,

    #[account(mut)]
    pub owner: Signer<'info>,

    pub  system_program: Program<'info, System>
}

#[derive(Accounts)]
#[instruction(title: String)]   
pub struct DeleteEntry<'info> {
    #[account(
        mut,
        seeds = [title.as_bytes(), owner.key().as_ref()],
        bump,
        close = owner
    )]
    pub journal_entry: Account<'info, JournalEntryState>,

    #[account(mut)]
    pub owner: Signer<'info>,

    pub  system_program: Program<'info, System>
}

//日志账户结构
#[account]
#[derive(InitSpace)]
pub struct JournalEntryState {
    pub owner: Pubkey,

    #[max_len(50)]
    pub title: String,

    #[max_len(500)]
    pub message: String
}

#[error_code]
pub enum ErrorCode {
    #[msg("You are not the owner")]
    Unauthorized,

    #[msg("Journal entry cannot be deleted yet")]
    NotDeletable,

    #[msg("Too early to delete")]
    TooEarlyToDelete,
}
