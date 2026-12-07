data "aws_caller_identity" "frontend" {}

locals {
  frontend_origin = try("https://${aws_cloudfront_distribution.frontend[0].domain_name}", null)
}

resource "aws_s3_bucket" "frontend" {
  count  = var.enable_static_frontend ? 1 : 0
  bucket = "${local.name_prefix}-frontend-${data.aws_caller_identity.frontend.account_id}"
}

resource "aws_s3_bucket_public_access_block" "frontend" {
  count                   = var.enable_static_frontend ? 1 : 0
  bucket                  = aws_s3_bucket.frontend[0].id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_cloudfront_origin_access_control" "frontend" {
  count                             = var.enable_static_frontend ? 1 : 0
  name                              = "${local.name_prefix}-frontend"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

data "aws_cloudfront_cache_policy" "static" {
  count = var.enable_static_frontend ? 1 : 0
  name  = "Managed-CachingOptimized"
}

resource "aws_cloudfront_distribution" "frontend" {
  count               = var.enable_static_frontend ? 1 : 0
  enabled             = true
  is_ipv6_enabled     = true
  default_root_object = "index.html"
  comment             = "${local.name_prefix} frontend"
  price_class         = "PriceClass_200"

  origin {
    domain_name              = aws_s3_bucket.frontend[0].bucket_regional_domain_name
    origin_id                = "static-site"
    origin_access_control_id = aws_cloudfront_origin_access_control.frontend[0].id
    s3_origin_config {
      origin_access_identity = ""
    }
  }

  default_cache_behavior {
    target_origin_id       = "static-site"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD", "OPTIONS"]
    cached_methods         = ["GET", "HEAD"]
    compress               = true
    cache_policy_id        = data.aws_cloudfront_cache_policy.static[0].id
  }

  dynamic "custom_error_response" {
    for_each = [403, 404]
    content {
      error_code            = custom_error_response.value
      response_code         = 200
      response_page_path    = "/index.html"
      error_caching_min_ttl = 0
    }
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }
  viewer_certificate {
    cloudfront_default_certificate = true
  }
}

resource "aws_s3_bucket_policy" "frontend" {
  count  = var.enable_static_frontend ? 1 : 0
  bucket = aws_s3_bucket.frontend[0].id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "cloudfront.amazonaws.com" }
      Action    = "s3:GetObject"
      Resource  = "${aws_s3_bucket.frontend[0].arn}/*"
      Condition = { StringEquals = { "AWS:SourceArn" = aws_cloudfront_distribution.frontend[0].arn } }
    }]
  })
}

output "frontend_url" {
  value = local.frontend_origin
}

output "frontend_bucket" {
  value = try(aws_s3_bucket.frontend[0].id, null)
}

output "frontend_distribution_id" {
  value = try(aws_cloudfront_distribution.frontend[0].id, null)
}
