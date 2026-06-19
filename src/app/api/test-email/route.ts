import { Resend } from 'resend';
import { NextResponse } from 'next/server';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function GET() {
  try {
    const { data, error } = await resend.emails.send({
      from: 'Events District <hello@eventsdistrict.co.ke>',
      to: ['curtissila4@gmail.com'], // ✅ Your personal email
      subject: '🎉 Your Domain is Working!',
      html: `
        <h1>Congratulations Curtis! 🎉</h1>
        <p>Your domain <strong>eventsdistrict.co.ke</strong> is fully set up.</p>
        <p>You can now send emails from your custom domain.</p>
        <p>🎊 Welcome to Events District!</p>
        <hr>
        <p><small>This is a test email from your Events District website.</small></p>
      `
    });

    if (error) {
      return NextResponse.json(
        { error: error.message || 'Failed to send email' },
        { status: 400 }
      );
    }

    return NextResponse.json({ 
      success: true, 
      message: '✅ Email sent successfully! Check your inbox at curtissila4@gmail.com',
      data: data
    });
    
  } catch (error) {
    const errorMessage = error instanceof Error 
      ? error.message 
      : 'An unexpected error occurred';
    
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}