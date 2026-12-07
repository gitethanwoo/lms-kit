# Verifies the app's domain for sending email with SES. New SES accounts start in the
# sandbox and can only send to verified addresses until AWS grants production access.
resource "aws_sesv2_email_identity" "domain" {
  count          = local.has_domain ? 1 : 0
  email_identity = var.domain_name
}

resource "aws_route53_record" "ses_dkim" {
  count   = local.has_domain ? 3 : 0
  zone_id = var.route53_zone_id
  name    = "${aws_sesv2_email_identity.domain[0].dkim_signing_attributes[0].tokens[count.index]}._domainkey.${var.domain_name}"
  type    = "CNAME"
  ttl     = 1800
  records = ["${aws_sesv2_email_identity.domain[0].dkim_signing_attributes[0].tokens[count.index]}.dkim.amazonses.com"]
}
