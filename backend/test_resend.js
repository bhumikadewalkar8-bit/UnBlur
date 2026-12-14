require('dotenv').config();

const { Resend } = require('resend');

const resend = new Resend(process.env.RESEND_API_KEY);

async function testEmail() {
    try {
        console.log("Testing Resend...");

        const { data, error } = await resend.emails.send({
            from: 'UNBLUR <onboarding@resend.dev>',
            to: 'sanviyadav0202@gmail.com',
            subject: 'UNBLUR Resend Test',
            html: '<h1>Resend is working!</h1><p>Email integration successful.</p>'
        });

        if (error) {
            console.log("RESEND ERROR:", error);
            return;
        }

        console.log("EMAIL SENT SUCCESSFULLY!");
        console.log(data);

    } catch (err) {
        console.log("ERROR:", err);
    }
}

testEmail();